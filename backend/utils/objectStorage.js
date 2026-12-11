const fs = require("fs");
const path = require("path");
const {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");

let client;

const readConfig = () => {
  const accountId = process.env.R2_ACCOUNT_ID;
  const config = {
    endpoint:
      process.env.R2_ENDPOINT ||
      (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : ""),
    bucket: process.env.R2_BUCKET_NAME,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  };
  const values = Object.values(config);
  const configured = values.some(Boolean);

  if (configured && values.some((value) => !value)) {
    throw new Error(
      "R2 тохиргооны endpoint, bucket, access key-үүдийг бүрэн оруулна уу",
    );
  }

  return configured ? config : null;
};

const getClient = () => {
  const config = readConfig();
  if (!config) return null;

  if (!client) {
    client = new S3Client({
      endpoint: config.endpoint,
      region: "auto",
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }

  return { client, bucket: config.bucket };
};

const isR2ObjectUrl = (value) =>
  typeof value === "string" && value.startsWith("r2://");

const objectKeyFromUrl = (value) => {
  if (!isR2ObjectUrl(value)) return null;
  const key = value.slice("r2://".length).replace(/^\/+/, "");
  if (!key || key.split("/").includes("..")) return null;
  return key;
};

const storeObjectUpload = async (file, folder, contentType) => {
  const storage = getClient();
  if (!storage) {
    return `/uploads/${folder}/${path.basename(file.filename)}`;
  }

  const key = `${folder}/${path.basename(file.filename)}`;
  try {
    await new Upload({
      client: storage.client,
      params: {
        Bucket: storage.bucket,
        Key: key,
        Body: fs.createReadStream(file.path),
        ContentLength: file.size,
        ContentType: contentType,
      },
      queueSize: 2,
      partSize: 8 * 1024 * 1024,
      leavePartsOnError: false,
    }).done();
  } catch (error) {
    const code = error?.cause?.code || error?.code;
    if (["EPROTO", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND"].includes(code)) {
      throw new Error(
        "Cloudflare R2-тэй холбогдож чадсангүй. R2_ENDPOINT болон серверийн outbound HTTPS/TLS холболтыг шалгана уу.",
      );
    }
    throw error;
  }

  return `r2://${key}`;
};

const storePdfUpload = (file) =>
  storeObjectUpload(file, "books", "application/pdf");

const storeImageUpload = (file) =>
  storeObjectUpload(
    file,
    "covers",
    file.mimetype || "application/octet-stream",
  );

const deleteR2Object = async (url) => {
  const key = objectKeyFromUrl(url);
  if (!key) return false;
  const storage = getClient();
  if (!storage) return false;

  await storage.client.send(
    new DeleteObjectCommand({ Bucket: storage.bucket, Key: key }),
  );
  return true;
};

const getR2ObjectBuffer = async (url) => {
  const key = objectKeyFromUrl(url);
  if (!key) return null;
  const storage = getClient();
  if (!storage) return null;

  const response = await storage.client.send(
    new GetObjectCommand({ Bucket: storage.bucket, Key: key }),
  );
  const chunks = [];
  for await (const chunk of response.Body) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
};

const getR2ObjectInfo = async (url) => {
  const key = objectKeyFromUrl(url);
  if (!key) return null;
  const storage = getClient();
  if (!storage) return null;

  const response = await storage.client.send(
    new HeadObjectCommand({ Bucket: storage.bucket, Key: key }),
  );
  return {
    client: storage.client,
    bucket: storage.bucket,
    key,
    size: response.ContentLength,
  };
};

const getR2ObjectStream = async (info, range) => {
  const response = await info.client.send(
    new GetObjectCommand({
      Bucket: info.bucket,
      Key: info.key,
      ...(range ? { Range: range } : {}),
    }),
  );
  return response;
};

module.exports = {
  deleteR2Object,
  getR2ObjectBuffer,
  getR2ObjectInfo,
  getR2ObjectStream,
  isR2ObjectUrl,
  storeImageUpload,
  storePdfUpload,
};
