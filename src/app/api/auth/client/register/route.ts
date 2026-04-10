import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Client from '@/models/Client';
import { sendEmail } from '@/lib/email';
import { welcomeEmailTemplate } from '@/lib/email-templates';

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    
    const body = await request.json();
    const {
      name,
      documentType,
      documentNumber,
      phone,
      email,
      password,
      address,
      city,
      district
    } = body;

    // Validar campos requeridos
    if (!name || !documentType || !documentNumber || !phone || !email || !password) {
      return NextResponse.json({
        success: false,
        message: 'Todos los campos requeridos deben ser proporcionados'
      }, { status: 400 });
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      return NextResponse.json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      }, { status: 400 });
    }

    // Verificar si el cliente ya existe
    const existingClient = await Client.findOne({
      $or: [
        { documentNumber },
        { email: email.toLowerCase() }
      ]
    });
    
    if (existingClient) {
      return NextResponse.json({
        success: false,
        message: 'Ya existe un cliente con ese documento o email'
      }, { status: 400 });
    }

    // Crear nuevo cliente
    const newClient = new Client({
      name,
      documentType,
      documentNumber,
      phone,
      email: email.toLowerCase(),
      password, // Se hasheará automáticamente en el pre-save hook
      address,
      city,
      district
    });

    await newClient.save();

    // Retornar cliente sin password
    const clientData = newClient.toSafeObject();

    // Enviar email de bienvenida (no bloquea la respuesta si falla)
    console.log(`📧 Intentando enviar email de bienvenida a: ${newClient.email}`);
    try {
      const emailHtml = welcomeEmailTemplate(newClient.name);
      const emailResult = await sendEmail({
        to: newClient.email,
        subject: '¡Bienvenido a Palacio Gamer!',
        html: emailHtml
      });
      
      if (emailResult.success) {
        console.log('✅ Email de bienvenida enviado exitosamente');
      } else {
        console.error('❌ Error enviando email de bienvenida:', emailResult.error);
      }
    } catch (emailError) {
      // No fallar la operación si el email falla, solo loguear
      console.error('❌ Excepción al enviar email de bienvenida:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Cliente registrado exitosamente',
      client: clientData
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating client:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al registrar el cliente',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

