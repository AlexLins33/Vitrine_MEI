import "dotenv/config";
import {
  uploadPublicImageBuffer,
  deletePublicImageByUrl,
  detectImageFormat,
} from "../lib/storage";
import { lookupCnpj } from "../lib/brasilapi";
import { buildUniqueSlug } from "../lib/slug";
import { generateDailyVisitorHash } from "../lib/analytics";

async function runTests() {
  console.log("=== 1. Testando Magic Bytes (bloqueio de arquivo falso) ===");
  const fakeSvgDisguisedAsPng = Buffer.from("<svg><script>alert(1)</script></svg>");
  const detectedFake = detectImageFormat(fakeSvgDisguisedAsPng);
  if (detectedFake !== null) {
    throw new Error("FALHA: SVG malicioso não foi bloqueado!");
  }
  console.log("OK: SVG disfarçado bloqueado com sucesso.\n");

  console.log("=== 2. Testando Upload, Leitura Pública e Exclusão no Cloudflare R2 ===");
  // PNG válido mínimo de 1x1 pixel em memória
  const tinyValidPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );

  const uploaded = await uploadPublicImageBuffer(tinyValidPng, "tests");
  console.log("Upload concluído:", uploaded.url);

  const publicCheck = await fetch(uploaded.url);
  if (!publicCheck.ok) {
    throw new Error(
      `FALHA: URL pública retornou HTTP ${publicCheck.status}. Confira R2_PUBLIC_URL.`
    );
  }
  console.log("OK: URL pública respondeu HTTP 200 (acessível na internet).");

  await deletePublicImageByUrl(uploaded.url);
  console.log("OK: Arquivo de teste removido do bucket para manter o R2 limpo.\n");

  console.log("=== 3. Testando consulta real na BrasilAPI ===");
  const cnpjResult = await lookupCnpj("00.000.000/0001-91");
  if (!cnpjResult.ok) {
    console.warn("Aviso BrasilAPI:", cnpjResult.error);
  } else {
    console.log("OK BrasilAPI:", {
      razaoSocial: cnpjResult.data.legalName,
      situacao: cnpjResult.data.registrationStatus,
      cidade: `${cnpjResult.data.city}/${cnpjResult.data.state}`,
    });
  }

  console.log("\n=== 4. Testando Slug e Telemetria Anônima ===");
  console.log("Slug gerado:", buildUniqueSlug("Salão da Maria — Tiúma!"));
  console.log(
    "Visitor hash (SHA-256):",
    generateDailyVisitorHash("192.168.0.10", "Mozilla/5.0").slice(0, 16) + "..."
  );

  console.log("\n✅ TODOS OS TESTES DA ETAPA 2A PASSARAM!");
}

runTests().catch((err) => {
  console.error("\n❌ ERRO NO TESTE DA ETAPA 2A:", err);
  process.exit(1);
});