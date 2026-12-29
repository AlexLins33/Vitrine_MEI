import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import crypto from "node:crypto";

const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

type AllowedImageFormat = {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
};

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucketName = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");

  if (
    !accountId ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucketName ||
    !publicUrl
  ) {
    throw new Error(
      "Configuração do Cloudflare R2 incompleta. Verifique as variáveis R2_* no .env."
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl };
}

let cachedClient: S3Client | null = null;

function getR2Client(): S3Client {
  if (cachedClient) return cachedClient;

  const { accountId, accessKeyId, secretAccessKey } = getR2Config();

  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    // Evita cabeçalhos de checksum incompatíveis de versões novas do AWS SDK com o R2
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  return cachedClient;
}

/**
 * Inspeciona os primeiros bytes reais do arquivo (Magic Bytes) para detectar o formato verdadeiro.
 * Bloqueia automaticamente SVG (risco de XSS), PDFs e arquivos renomeados.
 */
export function detectImageFormat(buffer: Buffer): AllowedImageFormat | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // WebP: "RIFF" (bytes 0-3) + "WEBP" (bytes 8-11)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  return null;
}

export type UploadImageResult = {
  key: string;
  url: string;
  mime: string;
  size: number;
};

/** Valida e envia um Buffer de imagem para o bucket público do R2 */
export async function uploadPublicImageBuffer(
  buffer: Buffer,
  folder: "businesses" | "events" | "tests"
): Promise<UploadImageResult> {
  if (buffer.length === 0) {
    throw new Error("Arquivo vazio.");
  }

  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("A imagem excede o limite máximo de 3 MB.");
  }

  const format = detectImageFormat(buffer);
  if (!format) {
    throw new Error(
      "Formato de imagem não permitido. Envie apenas JPG, PNG ou WebP válidos."
    );
  }

  const { bucketName, publicUrl } = getR2Config();
  const key = `${folder}/${crypto.randomUUID()}.${format.ext}`;

  await getR2Client().send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: format.mime,
      // Cache longo no navegador (cada upload ganha UUID único)
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return {
    key,
    url: `${publicUrl}/${key}`,
    mime: format.mime,
    size: buffer.length,
  };
}

/** Atalho para receber direto um `File` vindo de um FormData / Server Action */
export async function uploadPublicImageFile(
  file: File,
  folder: "businesses" | "events" | "tests"
): Promise<UploadImageResult> {
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("A imagem excede o limite máximo de 3 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  return uploadPublicImageBuffer(Buffer.from(arrayBuffer), folder);
}

/** Remove uma imagem antiga do R2 usando a URL pública salva no banco */
export async function deletePublicImageByUrl(url: string): Promise<void> {
  const { bucketName, publicUrl } = getR2Config();

  if (!url.startsWith(`${publicUrl}/`)) {
    return;
  }

  const key = url.slice(publicUrl.length + 1);
  if (!key) return;

  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })
  );
}