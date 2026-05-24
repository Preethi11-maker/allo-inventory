import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {

    const warehouse1 = await prisma.warehouse.create({
        data: {
            name: "Chennai Warehouse",
            location: "Chennai",
        },
    });

    const warehouse2 = await prisma.warehouse.create({
        data: {
            name: "Bangalore Warehouse",
            location: "Bangalore",
        },
    });

    const product1 = await prisma.product.create({
        data: {
            name: "iPhone 15",
            price: 79999,
        },
    });

    const product2 = await prisma.product.create({
        data: {
            name: "Samsung S24",
            price: 69999,
        },
    });

    await prisma.inventory.createMany({
        data: [
            {
                productId: product1.id,
                warehouseId: warehouse1.id,
                totalStock: 10,
                reservedStock: 0,
            },
            {
                productId: product1.id,
                warehouseId: warehouse2.id,
                totalStock: 5,
                reservedStock: 0,
            },
            {
                productId: product2.id,
                warehouseId: warehouse1.id,
                totalStock: 8,
                reservedStock: 0,
            },
        ],
    });

    console.log("Database seeded successfully");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });