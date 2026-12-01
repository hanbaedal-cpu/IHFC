import { Schema, models, model } from "mongoose";

const GalleryAssetSchema = new Schema(
  {
    mimeType: { type: String, required: true },
    originalName: { type: String, default: "" },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const GalleryAsset =
  models.GalleryAsset || model("GalleryAsset", GalleryAssetSchema);