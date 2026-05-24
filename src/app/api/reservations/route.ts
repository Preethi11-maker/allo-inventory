import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";

export async function POST(req: NextRequest) {

    try {

        const body = await req.json();

        const {
            productId,
            warehouseId,
            quantity,
        } = body;

        if (!productId || !warehouseId || !quantity) {

            return NextResponse.json(
                {
                    error: "Missing required fields",
                },
                {
                    status: 400,
                }
            );
        }

        const result = await prisma.$transaction(async (tx) => {

            const inventory = await tx.inventory.findFirst({
                where: {
                    productId,
                    warehouseId,
                },
            });

            if (!inventory) {

                throw new Error("Inventory not found");
            }

            const availableStock =
                inventory.totalStock - inventory.reservedStock;

            if (availableStock < quantity) {

                throw new Error("Insufficient stock");
            }

            await tx.inventory.update({
                where: {
                    id: inventory.id,
                },
                data: {
                    reservedStock: {
                        increment: quantity,
                    },
                },
            });

            const reservation = await tx.reservation.create({
                data: {
                    productId,
                    warehouseId,
                    quantity,
                    status: "CONFIRMED",
                    expiresAt: new Date(
                        Date.now() + 15 * 60 * 1000
                    ),
                },
            });

            return reservation;
        });

        return NextResponse.json({
            success: true,
            reservation: result,
        });

    } catch (error) {

        return NextResponse.json(
            {
                success: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Something went wrong",
            },
            {
                status: 400,
            }
        );
    }
}