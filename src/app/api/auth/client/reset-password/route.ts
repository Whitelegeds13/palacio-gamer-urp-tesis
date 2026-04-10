import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Client from '@/models/Client';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { email, token, newPassword } = body;

    if (!email || !token || !newPassword) {
      return NextResponse.json({ success: false, message: 'Datos incompletos' }, { status: 400 });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json({ success: false, message: 'Contraseña inválida' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const client = await Client.findOne({ email: email.toLowerCase(), resetPasswordToken: tokenHash });

    if (!client || !client.resetPasswordExpires || client.resetPasswordExpires.getTime() < Date.now()) {
      return NextResponse.json({ success: false, message: 'Token inválido o expirado' }, { status: 400 });
    }

    client.password = newPassword;
    client.resetPasswordToken = undefined;
    client.resetPasswordExpires = undefined;
    await client.save();

    return NextResponse.json({ success: true, message: 'Contraseña actualizada' });

  } catch (error) {
    return NextResponse.json({ success: false, message: 'Error al restablecer contraseña' }, { status: 500 });
  }
}
