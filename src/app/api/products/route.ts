import { NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";
export async function GET() {

    const products = await prisma.product.findMany({
        include: {
            inventories: {
                include: {
                    warehouse: true,
                },
            },
        },
    });

    const formattedProducts = products.map((product) => ({
        id: product.id,
        name: product.name,
        price: product.price,

        inventories: product.inventories.map((inventory) => ({
            warehouseId: inventory.warehouseId,
            warehouseName: inventory.warehouse.name,

            totalStock: inventory.totalStock,
            reservedStock: inventory.reservedStock,

            availableStock:
                inventory.totalStock - inventory.reservedStock,
        })),
    }));

    return NextResponse.json(formattedProducts);
}