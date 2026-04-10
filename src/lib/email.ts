// Importación compatible con Next.js 15 y Turbopack
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as nodemailerModule from 'nodemailer';

// Configuración del transporter de email
const createTransporter = () => {
  // El método correcto es createTransport
  // Manejar diferentes formas de importación (CommonJS, ESM, Turbopack)
  const nodemailer = (nodemailerModule as any).default || nodemailerModule;
  const createTransportFn = nodemailer.createTransport;

  if (!createTransportFn || typeof createTransportFn !== 'function') {
    console.error('❌ Nodemailer debug:', {
      hasNodemailer: !!nodemailer,
      hasDefault: !!(nodemailerModule as any).default,
      hasCreateTransport: !!nodemailer?.createTransport,
      type: typeof nodemailer?.createTransport,
      keys: Object.keys(nodemailer || {})
    });
    throw new Error('No se pudo encontrar el método createTransport de nodemailer');
  }

  // En desarrollo, usar Ethereal Email (email de prueba) si no hay configuración
  if (process.env.NODE_ENV === 'development' && !process.env.SMTP_HOST) {
    return createTransportFn({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: process.env.ETHEREAL_USER || 'ethereal.user@ethereal.email',
        pass: process.env.ETHEREAL_PASS || 'ethereal.pass'
      }
    });
  }

  // Configuración para producción con SMTP
  return createTransportFn({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true para 465, false para otros puertos
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: {
      rejectUnauthorized: false // Solo para desarrollo, en producción debería ser true
    }
  });
};

// Interfaz para datos de email
export interface EmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  attachments?: Array<{ filename: string; content: Buffer | string; contentType?: string }>;
}

// Función para enviar email
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    // Verificar que las variables de entorno estén configuradas
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      const errorMsg = 'Variables de entorno SMTP no configuradas. Verifica SMTP_USER y SMTP_PASS en .env.local';
      console.error('❌ EMAIL ERROR:', errorMsg);
      return {
        success: false,
        error: errorMsg
      };
    }

    const transporter = createTransporter();
    
    // Verificar conexión antes de enviar
    console.log('📧 Verificando conexión SMTP...');
    await transporter.verify();
    console.log('✅ Conexión SMTP verificada correctamente');
    
    const fromEmail = options.from || process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@palaciogamer.com';
    const fromName = process.env.SMTP_FROM_NAME || 'Palacio Gamer';

    const mailOptions = {
      from: `"${fromName}" <${fromEmail}>`,
      to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
      subject: options.subject,
      html: options.html,
      text: options.text || options.html.replace(/<[^>]*>/g, ''),
      attachments: options.attachments
    };

    console.log(`📧 Enviando email a: ${mailOptions.to}`);
    console.log(`📧 Desde: ${mailOptions.from}`);
    console.log(`📧 Asunto: ${mailOptions.subject}`);

    const info = await transporter.sendMail(mailOptions);
    
    console.log('✅ Email enviado exitosamente. MessageId:', info.messageId);
    
    return {
      success: true,
      messageId: info.messageId
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido al enviar email';
    console.error('❌ ERROR ENVIANDO EMAIL:', errorMessage);
    if (error instanceof Error) {
      console.error('❌ Stack trace:', error.stack);
    }
    return {
      success: false,
      error: errorMessage
    };
  }
}

// Verificar conexión del transporter (útil para testing)
export async function verifyEmailConnection(): Promise<boolean> {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    return true;
  } catch (error) {
    console.error('Error verifying email connection:', error);
    return false;
  }
}
