import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';
import Role from '@/models/Role';
import Department from '@/models/Department';
import { sampleRoles } from '@/utils/seedData';

export async function POST() {
  try {
    // Connect to database
    await connectDB();

    // Check if default admin already exists
    const existingAdmin = await Employee.findOne({ employeeId: 'ADMIN001' });

    if (existingAdmin) {
      return NextResponse.json({
        success: false,
        message: 'El usuario administrador por defecto ya existe',
        employee: {
          employeeId: existingAdmin.employeeId,
          name: existingAdmin.name,
          role: existingAdmin.role
        }
      });
    }

    // Create roles if they don't exist
    let adminRole = await Role.findOne({ name: 'administrador' });
    if (!adminRole) {
      const adminRoleData = sampleRoles.find(r => r.name === 'administrador');
      if (adminRoleData) {
        adminRole = new Role(adminRoleData);
        await adminRole.save();
      }
    }

    // Create departments if they don't exist
    let adminDepartment = await Department.findOne({ name: 'Administración' });
    if (!adminDepartment) {
      adminDepartment = new Department({
        name: 'Administración',
        description: 'Departamento de administración general',
        manager: 'ADMIN001',
        budget: 100000,
        location: 'Edificio Principal - Piso 1',
        isActive: true
      });
      await adminDepartment.save();
    }

    // Create default admin user with ObjectId references
    const defaultAdmin = new Employee({
      employeeId: 'ADMIN001',
      password: 'admin123',
      name: 'Administrador Principal',
      email: 'admin@techstore.com',
      role: adminRole?._id,
      department: adminDepartment._id,
      isActive: true
    });

    await defaultAdmin.save();

    return NextResponse.json({
      success: true,
      message: 'Usuario administrador por defecto creado exitosamente',
      employee: {
        employeeId: defaultAdmin.employeeId,
        name: defaultAdmin.name,
        email: defaultAdmin.email,
        role: adminRole?.name || 'administrador',
        department: adminDepartment.name
      },
      credentials: {
        employeeId: 'ADMIN001',
        password: 'admin123'
      }
    });

  } catch (error) {
    console.error('Error creando usuario por defecto:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error creando usuario por defecto',
        error: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await connectDB();
    
    // Check if default admin exists
    const existingAdmin = await Employee.findOne({ employeeId: 'ADMIN001' });
    
    return NextResponse.json({
      exists: !!existingAdmin,
      employee: existingAdmin ? {
        employeeId: existingAdmin.employeeId,
        name: existingAdmin.name,
        role: existingAdmin.role,
        department: existingAdmin.department,
        isActive: existingAdmin.isActive
      } : null
    });
    
  } catch (error) {
    console.error('Error verificando usuario por defecto:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Error verificando usuario por defecto' 
      },
      { status: 500 }
    );
  }
}