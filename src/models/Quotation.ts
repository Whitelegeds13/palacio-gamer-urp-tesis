import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IQuotationItem {
  product?: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface IQuotation extends Document {
  code: string;
  client: Types.ObjectId;
  items: IQuotationItem[];
  currency: 'PEN' | 'USD' | 'EUR';
  subtotal: number;
  igv: number;
  total: number;
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'EXPIRED';
  validUntil?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuotationItemSchema = new Schema<IQuotationItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  subtotal: { type: Number, required: true, min: 0 }
}, { _id: false });

const QuotationSchema: Schema = new Schema({
  code: { type: String, required: true, unique: true, trim: true },
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  items: { type: [QuotationItemSchema], default: [] },
  currency: { type: String, enum: ['PEN', 'USD', 'EUR'], default: 'PEN' },
  subtotal: { type: Number, required: true, min: 0 },
  igv: { type: Number, required: true, min: 0, default: 0 },
  total: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['DRAFT', 'SENT', 'APPROVED', 'EXPIRED'], default: 'DRAFT' },
  validUntil: { type: Date },
  notes: { type: String, trim: true }
}, { timestamps: true });

QuotationSchema.index({ client: 1 });
QuotationSchema.index({ code: 1 });

if (mongoose.models.Quotation) {
  delete mongoose.models.Quotation;
}

export default mongoose.model<IQuotation>('Quotation', QuotationSchema);
