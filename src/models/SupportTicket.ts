import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISupportTicket extends Document {
  code: string;
  client: Types.ObjectId;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema: Schema = new Schema({
  code: { type: String, required: true, unique: true, trim: true },
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  subject: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'], default: 'OPEN' },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

SupportTicketSchema.index({ client: 1 });
SupportTicketSchema.index({ status: 1 });
SupportTicketSchema.index({ code: 1 });

if (mongoose.models.SupportTicket) {
  delete mongoose.models.SupportTicket;
}

export default mongoose.model<ISupportTicket>('SupportTicket', SupportTicketSchema);
