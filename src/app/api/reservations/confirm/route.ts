import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(req: NextRequest) {

    try {

        const body = await req.json();

        const {
            reservationId,
        } = body;

        if (!reservationId) {

            return NextResponse.json(
                {
                    error: "Reservation ID required",
                },
                {
                    status: 400,
                }
            );
        }

        const result =
            await prisma.$transaction(
                async (tx) => {

                    const reservation =
                        await tx.reservation.findUnique({
                            where: {
                                id: reservationId,
                            },
                        });

                    if (!reservation) {

                        throw new Error(
                            "Reservation not found"
                        );
                    }

                    if (
                        reservation.status !==
                        "CONFIRMED"
                    ) {

                        throw new Error(
                            "Reservation is not active"
                        );
                    }

                    const inventory =
                        await tx.inventory.findFirst({
                            where: {
                                productId:
                                reservation.productId,
                                warehouseId:
                                reservation.warehouseId,
                            },
                        });

                    if (!inventory) {

                        throw new Error(
                            "Inventory not found"
                        );
                    }

                    await tx.inventory.update({
                        where: {
                            id: inventory.id,
                        },
                        data: {
                            totalStock: {
                                decrement:
                                reservation.quantity,
                            },

                            reservedStock: {
                                decrement:
                                reservation.quantity,
                            },
                        },
                    });

                    const updatedReservation =
                        await tx.reservation.update({
                            where: {
                                id: reservation.id,
                            },
                            data: {
                                status:
                                    "PURCHASED",
                                confirmedAt:
                                    new Date(),
                            },
                        });

                    return updatedReservation;
                }
            );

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