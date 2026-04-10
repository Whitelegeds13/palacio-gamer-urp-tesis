import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Sale from '@/models/Sale';
import Product from '@/models/Product';
import Client from '@/models/Client';
import Employee from '@/models/Employee';
import Purchase from '@/models/Purchase';
import StockMovement from '@/models/StockMovement';

// GET - Dashboard principal con métricas clave
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month'; // day, week, month, year

    // Calcular fechas según el período
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // MÉTRICAS DE VENTAS
    const salesMetrics = await Sale.aggregate([
      {
        $match: {
          issueDate: { $gte: startDate },
          $or: [
            { isActive: true },
            { isActive: { $exists: false } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
          avgSale: { $avg: '$total' },
          completedSales: {
            $sum: {
              $cond: [{ $eq: ['$status', 'PAGADO'] }, 1, 0]
            }
          },
          pendingSales: {
            $sum: {
              $cond: [{ $eq: ['$status', 'PENDIENTE'] }, 1, 0]
            }
          }
        }
      }
    ]);

    // VENTAS POR DÍA (últimos 7 días)
    const salesByDay = await Sale.aggregate([
      {
        $match: {
          issueDate: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) },
          $or: [
            { isActive: true },
            { isActive: { $exists: false } }
          ]
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$issueDate'
            }
          },
          count: { $sum: 1 },
          revenue: { $sum: '$total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // MÉTRICAS DE INVENTARIO
    const inventoryMetrics = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalStock: { $sum: '$stock' },
          totalValue: { $sum: { $multiply: ['$stock', '$price'] } },
          lowStockProducts: {
            $sum: {
              $cond: [{ $lte: ['$stock', '$minStock'] }, 1, 0]
            }
          },
          outOfStockProducts: {
            $sum: {
              $cond: [{ $eq: ['$stock', 0] }, 1, 0]
            }
          }
        }
      }
    ]);

    // MOVIMIENTOS DE STOCK RECIENTES
    const recentMovements = await StockMovement.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
          isActive: true
        }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // TOP PRODUCTOS VENDIDOS
    const topProducts = await Sale.aggregate([
      {
        $match: {
          issueDate: { $gte: startDate },
          $or: [
            { isActive: true },
            { isActive: { $exists: false } }
          ]
        }
      },
      {
        $lookup: {
          from: 'saleitems',
          localField: '_id',
          foreignField: 'sale',
          as: 'items'
        }
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: '$items.subtotal' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 5 }
    ]);

    // Obtener detalles de productos
    const productIds = topProducts.map(p => p._id);
    const products = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map(p => [p._id.toString(), p]));

    const topProductsWithDetails = topProducts.map(item => ({
      ...item,
      product: productMap.get(item._id.toString()) ? {
        _id: productMap.get(item._id.toString())?._id,
        name: productMap.get(item._id.toString())?.name,
        code: productMap.get(item._id.toString())?.code
      } : null
    }));

    // MÉTRICAS DE COMPRAS
    const purchaseMetrics = await Purchase.aggregate([
      {
        $match: {
          orderDate: { $gte: startDate },
          isActive: true
        }
      },
      {
        $group: {
          _id: null,
          totalPurchases: { $sum: 1 },
          totalAmount: { $sum: '$total' },
          avgPurchase: { $avg: '$total' },
          receivedPurchases: {
            $sum: {
              $cond: [{ $eq: ['$status', 'received'] }, 1, 0]
            }
          },
          pendingPurchases: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, 1, 0]
            }
          }
        }
      }
    ]);

    // MÉTRICAS DE CLIENTES
    const clientMetrics = await Client.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalClients: { $sum: 1 }
        }
      }
    ]);

    // NUEVOS CLIENTES EN EL PERÍODO
    const newClients = await Client.countDocuments({
      createdAt: { $gte: startDate },
      isActive: true
    });

    // MÉTRICAS DE EMPLEADOS
    const employeeMetrics = await Employee.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalEmployees: { $sum: 1 }
        }
      }
    ]);

    // ALERTAS CRÍTICAS
    const criticalAlerts = await Product.find({
      $or: [
        { stock: 0 },
        { $expr: { $lte: ['$stock', '$minStock'] } }
      ],
      isActive: true
    }).limit(10);

    // TENDENCIAS (comparar con período anterior)
    const previousStartDate = new Date(startDate.getTime() - (now.getTime() - startDate.getTime()));
    
    const previousSales = await Sale.aggregate([
      {
        $match: {
          issueDate: { $gte: previousStartDate, $lt: startDate },
          $or: [
            { isActive: true },
            { isActive: { $exists: false } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$total' }
        }
      }
    ]);

    const currentSales = salesMetrics[0] || { totalSales: 0, totalRevenue: 0 };
    const previousSalesData = previousSales[0] || { totalSales: 0, totalRevenue: 0 };

    const salesGrowth = previousSalesData.totalSales > 0 ? 
      ((currentSales.totalSales - previousSalesData.totalSales) / previousSalesData.totalSales * 100) : 0;
    
    const revenueGrowth = previousSalesData.totalRevenue > 0 ? 
      ((currentSales.totalRevenue - previousSalesData.totalRevenue) / previousSalesData.totalRevenue * 100) : 0;

    return NextResponse.json({
      success: true,
      period,
      sales: {
        ...currentSales,
        growth: {
          sales: salesGrowth,
          revenue: revenueGrowth
        }
      },
      salesByDay,
      inventory: inventoryMetrics[0] || {
        totalProducts: 0,
        totalStock: 0,
        totalValue: 0,
        lowStockProducts: 0,
        outOfStockProducts: 0
      },
      recentMovements,
      topProducts: topProductsWithDetails,
      purchases: purchaseMetrics[0] || {
        totalPurchases: 0,
        totalAmount: 0,
        avgPurchase: 0,
        receivedPurchases: 0,
        pendingPurchases: 0
      },
      clients: {
        total: clientMetrics[0]?.totalClients || 0,
        new: newClients
      },
      employees: {
        total: employeeMetrics[0]?.totalEmployees || 0
      },
      alerts: {
        critical: criticalAlerts.length,
        products: criticalAlerts.map(p => ({
          _id: p._id,
          name: p.name,
          code: p.code,
          stock: p.stock,
          minStock: p.minStock
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al obtener los datos del dashboard',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}
