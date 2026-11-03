import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { getAdminUser } from "@/lib/auth";

const f = createUploadthing();

/** Only admins can upload, and only product-sized images. */
export const ourFileRouter = {
  productImage: f({ image: { maxFileSize: "4MB", maxFileCount: 8 } })
    .middleware(async () => {
      const admin = await getAdminUser();
      if (!admin) throw new UploadThingError("Not authorised.");
      return { adminId: admin.id };
    })
    .onUploadComplete(async ({ file }) => ({ url: file.ufsUrl })),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
