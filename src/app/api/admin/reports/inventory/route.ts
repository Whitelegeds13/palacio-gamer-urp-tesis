import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';
import StockMovement from '@/models/StockMovement';
import Brand from '@/models/Brand';
import Category from '@/models/Category';

// GET - Reportes de inventario
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('reportType') || 'overview'; // overview, movements, alerts, valuation
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const category = searchParams.get('category') || '';
    const brand = searchParams.get('brand') || '';

    // Construir filtros
    const filters: { isActive: boolean; category?: string; brand?: string } = { isActive: true };
    if (category) filters.category = category;
    if (brand) filters.brand = brand;

    // Obtener productos
    const products = await Product.find(filters);

    // Obtener brands y categories
    const brands = await Brand.find({ isActive: true });
    const categories = await Category.find({ isActive: true });
    const brandMap = new Map(brands.map(b => [b._id.toString(), b]));
    const categoryMap = new Map(categories.map(c => [c._id.toString(), c]));

    // Combinar datos de productos
    const productsWithDetails = products.map(product => {
      const safeProduct = product.toSafeObject();
      const brandData = brandMap.get(safeProduct.brand?.toString() || '');
      const categoryData = categoryMap.get(safeProduct.category?.toString() || '');

      return {
        ...safeProduct,
        brand: brandData ? {
          _id: brandData._id,
          name: brandData.name
        } : null,
        category: categoryData ? {
          _id: categoryData._id,
          name: categoryData.name
        } : null
      };
    });

    switch (reportType) {
      case 'overview':
        return await getInventoryOverview(productsWithDetails);
      
      case 'movements':
        return await getInventoryMovements(startDate, endDate);
      
      case 'alerts':
        return await getInventoryAlerts(productsWithDetails);
      
      case 'valuation':
        return await getInventoryValuation(productsWithDetails);
      
      default:
        return await getInventoryOverview(productsWithDetails);
    }
  } catch (error) {
    console.error('Error fetching inventory reports:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al obtener los reportes de inventario',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

async function getInventoryOverview(products: { stock: number; price: number; minStock: number; maxStock?: number; name: string; _id: string; category?: { name: string }; brand?: { name: string } }[]) {
  // Estadísticas generales
  const totalProducts = products.length;
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  
  // Productos con stock bajo
  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  const outOfStockProducts = products.filter(p => p.stock === 0);
  
  // Distribución por categoría
  const categoryDistribution = products.reduce((acc: { [key: string]: { count: number; stock: number; value: number } }, product) => {
    const categoryName = product.category?.name || 'Sin categoría';
    if (!acc[categoryName]) {
      acc[categoryName] = { count: 0, stock: 0, value: 0 };
    }
    acc[categoryName].count++;
    acc[categoryName].stock += product.stock;
    acc[categoryName].value += product.stock * product.price;
    return acc;
  }, {});

  // Distribución por marca
  const brandDistribution = products.reduce((acc: { [key: string]: { count: number; stock: number; value: number } }, product) => {
    const brandName = product.brand?.name || 'Sin marca';
    if (!acc[brandName]) {
      acc[brandName] = { count: 0, stock: 0, value: 0 };
    }
    acc[brandName].count++;
    acc[brandName].stock += product.stock;
    acc[brandName].value += product.stock * product.price;
    return acc;
  }, {});

  // Top productos por valor
  const topProductsByValue = products
    .sort((a, b) => (b.stock * b.price) - (a.stock * a.price))
    .slice(0, 10);

  return NextResponse.json({
    success: true,
    reportType: 'overview',
    summary: {
      totalProducts,
      totalStock,
      totalValue,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length
    },
    categoryDistribution,
    brandDistribution,
    topProductsByValue,
    lowStockProducts: lowStockProducts.slice(0, 10),
    outOfStockProducts: outOfStockProducts.slice(0, 10)
  });
}

async function getInventoryMovements(startDate: string, endDate: string) {
  const dateFilter: { createdAt?: { $gte: Date; $lte?: Date } } = {};
  if (startDate && endDate) {
    dateFilter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  } else {
    // Últimos 30 días por defecto
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    dateFilter.createdAt = { $gte: thirtyDaysAgo };
  }

  // Movimientos por tipo
  const movementsByType = await StockMovement.aggregate([
    { $match: { isActive: true, ...dateFilter } },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
        totalValue: { $sum: { $multiply: ['$quantity', '$priceAtSale'] } }
      }
    },
    { $sort: { count: -1 } }
  ]);

  // Movimientos por día
  const movementsByDay = await StockMovement.aggregate([
    { $match: { isActive: true, ...dateFilter } },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d',
            date: '$createdAt'
          }
        },
        count: { $sum: 1 },
        totalIn: {
          $sum: {
            $cond: [{ $gt: ['$quantity', 0] }, '$quantity', 0]
          }
        },
        totalOut: {
          $sum: {
            $cond: [{ $lt: ['$quantity', 0] }, { $abs: '$quantity' }, 0]
          }
        }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  // Top productos con más movimientos
  const topProductsByMovements = await StockMovement.aggregate([
    { $match: { isActive: true, ...dateFilter } },
    {
      $group: {
        _id: '$product',
        movementCount: { $sum: 1 },
        totalIn: {
          $sum: {
            $cond: [{ $gt: ['$quantity', 0] }, '$quantity', 0]
          }
        },
        totalOut: {
          $sum: {
            $cond: [{ $lt: ['$quantity', 0] }, { $abs: '$quantity' }, 0]
          }
        }
      }
    },
    { $sort: { movementCount: -1 } },
    { $limit: 10 }
  ]);

  // Obtener detalles de productos
  const productIds = topProductsByMovements.map(p => p._id);
  const products = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map(p => [p._id.toString(), p]));

  const topProductsWithDetails = topProductsByMovements.map(item => ({
    ...item,
    product: productMap.get(item._id.toString()) ? {
      _id: productMap.get(item._id.toString())?._id,
      name: productMap.get(item._id.toString())?.name,
      code: productMap.get(item._id.toString())?.code
    } : null
  }));

  return NextResponse.json({
    success: true,
    reportType: 'movements',
    movementsByType,
    movementsByDay,
    topProductsByMovements: topProductsWithDetails
  });
}

async function getInventoryAlerts(products: { stock: number; minStock: number; maxStock?: number; name: string; _id: string; price: number }[]) {
  // Productos con stock bajo
  const lowStockProducts = products.filter(p => p.stock <= p.minStock && p.stock > 0);
  
  // Productos agotados
  const outOfStockProducts = products.filter(p => p.stock === 0);
  
  // Productos con exceso de stock
  const overStockProducts = products.filter(p => p.maxStock && p.stock >= p.maxStock);

  // Productos próximos a agotarse (stock <= 2 * minStock)
  const criticalStockProducts = products.filter(p => 
    p.stock > 0 && p.stock <= (p.minStock * 2) && p.stock > p.minStock
  );

  // Valor de productos con alertas
  const lowStockValue = lowStockProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const outOfStockValue = outOfStockProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const overStockValue = overStockProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);

  return NextResponse.json({
    success: true,
    reportType: 'alerts',
    summary: {
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      overStockCount: overStockProducts.length,
      criticalStockCount: criticalStockProducts.length,
      lowStockValue,
      outOfStockValue,
      overStockValue
    },
    lowStockProducts: lowStockProducts.slice(0, 20),
    outOfStockProducts: outOfStockProducts.slice(0, 20),
    overStockProducts: overStockProducts.slice(0, 20),
    criticalStockProducts: criticalStockProducts.slice(0, 20)
  });
}

async function getInventoryValuation(products: { stock: number; price: number; category?: { name: string }; brand?: { name: string }; name: string; _id: string }[]) {
  // Valoración total por categoría
  const valuationByCategory = products.reduce((acc: { [key: string]: { stock: number; value: number; products: number } }, product) => {
    const categoryName = product.category?.name || 'Sin categoría';
    if (!acc[categoryName]) {
      acc[categoryName] = { stock: 0, value: 0, products: 0 };
    }
    acc[categoryName].stock += product.stock;
    acc[categoryName].value += product.stock * product.price;
    acc[categoryName].products++;
    return acc;
  }, {});

  // Valoración total por marca
  const valuationByBrand = products.reduce((acc: { [key: string]: { stock: number; value: number; products: number } }, product) => {
    const brandName = product.brand?.name || 'Sin marca';
    if (!acc[brandName]) {
      acc[brandName] = { stock: 0, value: 0, products: 0 };
    }
    acc[brandName].stock += product.stock;
    acc[brandName].value += product.stock * product.price;
    acc[brandName].products++;
    return acc;
  }, {});

  // Productos más valiosos
  const mostValuableProducts = products
    .sort((a, b) => (b.stock * b.price) - (a.stock * a.price))
    .slice(0, 20);

  // Productos menos valiosos
  const leastValuableProducts = products
    .filter(p => p.stock > 0)
    .sort((a, b) => (a.stock * a.price) - (b.stock * b.price))
    .slice(0, 20);

  // Distribución de valor
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const highValueProducts = products.filter(p => (p.stock * p.price) > (totalValue * 0.1));
  const mediumValueProducts = products.filter(p => 
    (p.stock * p.price) <= (totalValue * 0.1) && (p.stock * p.price) > (totalValue * 0.01)
  );
  const lowValueProducts = products.filter(p => (p.stock * p.price) <= (totalValue * 0.01));

  return NextResponse.json({
    success: true,
    reportType: 'valuation',
    summary: {
      totalValue,
      highValueCount: highValueProducts.length,
      mediumValueCount: mediumValueProducts.length,
      lowValueCount: lowValueProducts.length
    },
    valuationByCategory,
    valuationByBrand,
    mostValuableProducts,
    leastValuableProducts,
    valueDistribution: {
      high: highValueProducts.length,
      medium: mediumValueProducts.length,
      low: lowValueProducts.length
    }
  });
}
