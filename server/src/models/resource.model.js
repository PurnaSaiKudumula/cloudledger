import mongoose from 'mongoose';

export const PROVIDERS = ['AWS', 'Azure', 'GCP', 'Other'];
export const STATUSES = ['active', 'idle', 'planned', 'archived'];

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    provider: {
      type: String,
      required: [true, 'Provider is required'],
      enum: { values: PROVIDERS, message: '{VALUE} is not a supported provider' },
    },
    service: {
      type: String,
      required: [true, 'Service is required'],
      trim: true,
      minlength: [2, 'Service must be at least 2 characters'],
      maxlength: [80, 'Service cannot exceed 80 characters'],
    },
    monthlyCost: {
      type: Number,
      required: [true, 'Monthly cost is required'],
      min: [0, 'Monthly cost cannot be negative'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: '{VALUE} is not a supported status' },
      default: 'active',
    },
    region: {
      type: String,
      trim: true,
      maxlength: [40, 'Region cannot exceed 40 characters'],
      default: '',
    },
    owner: {
      type: String,
      trim: true,
      maxlength: [60, 'Owner cannot exceed 60 characters'],
      default: '',
    },
  },
  { timestamps: true, toJSON: { virtuals: false } },
);

resourceSchema.index({ name: 1 });

resourceSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

export const Resource = mongoose.model('Resource', resourceSchema);
