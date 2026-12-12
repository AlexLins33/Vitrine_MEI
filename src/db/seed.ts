import "dotenv/config";
import { db } from "./index";
import { neighborhoods, categories } from "./schema";

const slmNeighborhoods = [
  { name: "Centro", slug: "centro", zone: "Sede" },
  { name: "Tiúma", slug: "tiuma", zone: "Sede" },
  { name: "Nova Tiúma", slug: "nova-tiuma", zone: "Sede" },
  { name: "Parque Capibaribe", slug: "parque-capibaribe", zone: "Sede" },
  { name: "Pixete", slug: "pixete", zone: "Sede" },
  { name: "Muribara", slug: "muribara", zone: "Sede" },
  { name: "Capibaribe", slug: "capibaribe", zone: "Sede" },
  { name: "Várzea Fria", slug: "varzea-fria", zone: "Sede" },
  { name: "Penedo", slug: "penedo", zone: "Sede" },
  { name: "Caxangá / Vila do Reinado", slug: "vila-do-reinado", zone: "Sede" },
  { name: "Rosina Labanca", slug: "rosina-labanca", zone: "Sede" },
  { name: "Chã da Tábua", slug: "cha-da-tabua", zone: "Zona Rural" },
  { name: "Matriz da Luz", slug: "matriz-da-luz", zone: "Distrito" },
  { name: "Lajes", slug: "lajes", zone: "Distrito" },
];

const slmCategories = [
  { name: "Beleza e Estética", slug: "beleza-e-estetica", icon: "scissors" },
  { name: "Alimentação e Lanches", slug: "alimentacao-e-lanches", icon: "utensils" },
  { name: "Comércio Varejista", slug: "comercio-varejista", icon: "shopping-bag" },
  { name: "Manutenção e Reparos", slug: "manutencao-e-reparos", icon: "wrench" },
  { name: "Transporte e Entregas", slug: "transporte-e-entregas", icon: "truck" },
  { name: "Moda e Costura", slug: "moda-e-costura", icon: "shirt" },
  { name: "Informática e Celulares", slug: "informatica-e-celulares", icon: "laptop" },
  { name: "Construção e Reformas", slug: "construcao-e-reformas", icon: "hammer" },
  { name: "Serviços Domésticos", slug: "servicos-domesticos", icon: "home" },
  { name: "Saúde e Bem-Estar", slug: "saude-e-bem-estar", icon: "heart-pulse" },
];

async function seed() {
  console.log("Iniciando seed de São Lourenço da Mata...");

  await db
    .insert(neighborhoods)
    .values(slmNeighborhoods)
    .onConflictDoNothing({ target: neighborhoods.slug });

  await db
    .insert(categories)
    .values(slmCategories)
    .onConflictDoNothing({ target: categories.slug });

  console.log("Seed concluído com sucesso.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Erro ao rodar seed:", err);
  process.exit(1);
});