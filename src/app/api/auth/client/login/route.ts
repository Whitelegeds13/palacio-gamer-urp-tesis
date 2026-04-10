import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Client from '@/models/Client';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { email, password } = body;

    // Validar campos requeridos
    if (!email || !password) {
      return NextResponse.json({
        success: false,
        message: 'Email y contraseña son requeridos'
      }, { status: 400 });
    }

    // Buscar cliente por email e incluir password
    const client = await Client.findOne({ email: email.toLowerCase() })
      .select('+password');

    if (!client) {
      return NextResponse.json({
        success: false,
        message: 'Credenciales inválidas'
      }, { status: 401 });
    }

    // Verificar si el cliente está activo
    if (!client.isActive) {
      return NextResponse.json({
        success: false,
        message: 'Tu cuenta ha sido desactivada. Contacta con soporte.'
      }, { status: 403 });
    }

    // Comparar contraseña
    const isPasswordValid = await client.comparePassword(password);

    if (!isPasswordValid) {
      return NextResponse.json({
        success: false,
        message: 'Credenciales inválidas'
      }, { status: 401 });
    }

    // Retornar cliente sin password
    const clientData = client.toSafeObject();

    return NextResponse.json({
      success: true,
      message: 'Inicio de sesión exitoso',
      client: clientData
    }, { status: 200 });

  } catch (error) {
    console.error('Error logging in client:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al iniciar sesión',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

