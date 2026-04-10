import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';

export async function POST(request: NextRequest) {
  try {
    // Connect to database
    await connectDB();

    // Parse request body with error handling
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Error al procesar los datos de entrada' 
        },
        { status: 400 }
      );
    }

    const { employeeId, password } = body;

    // Validate input
    if (!employeeId || !password) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'ID de empleado y contraseña son requeridos' 
        },
        { status: 400 }
      );
    }

    // Find employee by employeeId (without populate for now)
    const employee = await Employee.findOne({ 
      employeeId: employeeId.toUpperCase(),
      isActive: true 
    });

    if (!employee) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Credenciales inválidas' 
        },
        { status: 401 }
      );
    }

    // Verify password
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const isPasswordValid = await (employee as any).comparePassword(password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Credenciales inválidas' 
        },
        { status: 401 }
      );
    }

    // Return success response with safe employee data
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const safeEmployeeData = (employee as any).toSafeObject();

    return NextResponse.json({
      success: true,
      message: 'Login exitoso',
      employee: {
        id: safeEmployeeData._id,
        employeeId: safeEmployeeData.employeeId,
        name: safeEmployeeData.name,
        email: safeEmployeeData.email,
        role: 'Administrador', // Default for now
        department: 'Administración' // Default for now
      }
    });

  } catch (error) {
    console.error('Error en login administrativo:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error interno del servidor',
        error: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    );
  }
}

// Handle other HTTP methods
export async function GET() {
  return NextResponse.json(
    { message: 'Método no permitido' },
    { status: 405 }
  );
}
