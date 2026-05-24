import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST() {

    try {

        const expiredReservations =
            await prisma.reservation.findMany({
                where: {
                    status: "CONFIRMED",
                    expiresAt: {
                        lte: new Date(),
                    },
                },
            });

        for (const reservation of expiredReservations) {

            await prisma.$transaction(async (tx) => {

                const inventory =
                    await tx.inventory.findFirst({
                        where: {
                            productId:
                            reservation.productId,
                            warehouseId:
                            reservation.warehouseId,
                        },
                    });

                if (!inventory) return;

                await tx.inventory.update({
                    where: {
                        id: inventory.id,
                    },
                    data: {
                        reservedStock: {
                            decrement:
                            reservation.quantity,
                        },
                    },
                });

                await tx.reservation.update({
                    where: {
                        id: reservation.id,
                    },
                    data: {
                        status: "EXPIRED",
                    },
                });
            });
        }

        return NextResponse.json({
            success: true,
            expiredCount:
            expiredReservations.length,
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
                status: 500,
            }
        );
    }
}