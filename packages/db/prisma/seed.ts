import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.pricingSettings.findFirst();
  if (!existing) {
    await prisma.pricingSettings.create({
      data: {
        bwPerPage: 2,
        colorPerPage: 10,
        photo4r: 15,
        photo5r: 25,
        photoA4: 50,
      },
    });
  }

  const appSettings = await prisma.appSettings.findFirst();
  if (!appSettings) {
    await prisma.appSettings.create({
      data: {
        requirePaymentBeforePrint: true,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });