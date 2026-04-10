import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Sale from '@/models/Sale';
import SaleItem from '@/models/SaleItem';
import Product from '@/models/Product';
import Client from '@/models/Client';
import Employee from '@/models/Employee';

// GET - Reportes de ventas
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const period = searchParams.get('period') || 'month'; // day, week, month, year
    // const groupBy = searchParams.get('groupBy') || 'date'; // date, product, client, employee
    const status = searchParams.get('status') || '';

    // Construir filtros de fecha
    const dateFilter: { issueDate?: { $gte: Date; $lte?: Date } } = {};
    if (startDate && endDate) {
      dateFilter.issueDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    } else {
      // Si no se especifican fechas, usar el período
      const now = new Date();
      let start: Date;
      
      switch (period) {
        case 'day':
          start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          start = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      
      dateFilter.issueDate = { $gte: start };
    }

    // Filtros adicionales
    const filters: { issueDate?: { $gte: Date; $lte: Date } | { $gte: Date }; $or?: Array<Record<string, unknown>>; status?: string } = { ...dateFilter };
    filters.$or = [
      { isActive: true },
      { isActive: { $exists: false } }
    ];
    if (status) {
      filters.status = status;
    }

    // Obtener ventas
    const sales = await Sale.find(filters).sort({ issueDate: -1 });

    // Estadísticas generales
    const totalSales = sales.length;
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
    const avgSale = totalSales > 0 ? totalRevenue / totalSales : 0;

    // Ventas por estado
    const salesByStatus = await Sale.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          total: { $sum: '$total' }
        }
      }
    ]);

    // Ventas por período
      // const groupByField = '$issueDate';
    let dateFormat = '%Y-%m-%d';
    
    switch (period) {
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%U';
        break;
      case 'month':
        dateFormat = '%Y-%m';
        break;
      case 'year':
        dateFormat = '%Y';
        break;
    }

    const salesByPeriod = await Sale.aggregate([
      { $match: filters },
      {
        $group: {
          _id: {
            $dateToString: {
              format: dateFormat,
              date: '$issueDate'
            }
          },
          count: { $sum: 1 },
          total: { $sum: '$total' },
          avg: { $avg: '$total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Top productos vendidos
    const topProducts = await SaleItem.aggregate([
      {
        $lookup: {
          from: 'sales',
          localField: 'sale',
          foreignField: '_id',
          as: 'saleData'
        }
      },
      { $unwind: '$saleData' },
      { $match: { 
        ...dateFilter,
        $or: [
          { 'saleData.isActive': true },
          { 'saleData.isActive': { $exists: false } }
        ]
      } },
      {
        $group: {
          _id: '$product',
          totalQuantity: { $sum: '$quantity' },
          totalRevenue: { $sum: '$subtotal' },
          salesCount: { $sum: 1 }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 }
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

    // Top clientes
    const topClients = await Sale.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$client',
          totalPurchases: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          avgPurchase: { $avg: '$total' }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 10 }
    ]);

    // Obtener detalles de clientes
    const clientIds = topClients.map(c => c._id);
    const clients = await Client.find({ _id: { $in: clientIds } });
    const clientMap = new Map(clients.map(c => [c._id.toString(), c]));

    const topClientsWithDetails = topClients.map(item => ({
      ...item,
      client: clientMap.get(item._id.toString()) ? {
        _id: clientMap.get(item._id.toString())?._id,
        name: clientMap.get(item._id.toString())?.name,
        email: clientMap.get(item._id.toString())?.email
      } : null
    }));

    // Top empleados
    const topEmployees = await Sale.aggregate([
      { $match: filters },
      {
        $group: {
          _id: '$worker',
          totalSales: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
          avgSale: { $avg: '$total' }
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: 10 }
    ]);

    // Obtener detalles de empleados
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const employeeIds = topEmployees.map((e: any) => e._id);
    const employees = await Employee.find({ _id: { $in: employeeIds } });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const employeeMap = new Map(employees.map((e: any) => [e._id.toString(), e]));

    const topEmployeesWithDetails = topEmployees.map(item => ({
      ...item,
      employee: employeeMap.get(item._id.toString()) ? {
        _id: employeeMap.get(item._id.toString())?._id,
        name: employeeMap.get(item._id.toString())?.name,
        employeeId: employeeMap.get(item._id.toString())?.employeeId
      } : null
    }));

    // Métricas de crecimiento
    // const currentPeriod = salesByPeriod;
    const previousPeriod = await Sale.aggregate([
      {
        $match: {
          issueDate: {
            $gte: new Date(new Date(startDate || new Date()).getTime() - (new Date(endDate || new Date()).getTime() - new Date(startDate || new Date()).getTime())),
            $lt: new Date(startDate || new Date())
          },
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

    const growthMetrics = {
      salesGrowth: previousPeriod[0] ? 
        ((totalSales - previousPeriod[0].totalSales) / previousPeriod[0].totalSales * 100) : 0,
      revenueGrowth: previousPeriod[0] ? 
        ((totalRevenue - previousPeriod[0].totalRevenue) / previousPeriod[0].totalRevenue * 100) : 0
    };

    return NextResponse.json({
      success: true,
      summary: {
        totalSales,
        totalRevenue,
        avgSale,
        growthMetrics
      },
      salesByStatus,
      salesByPeriod,
      topProducts: topProductsWithDetails,
      topClients: topClientsWithDetails,
      topEmployees: topEmployeesWithDetails
    });
  } catch (error) {
    console.error('Error fetching sales reports:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al obtener los reportes de ventas',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}
