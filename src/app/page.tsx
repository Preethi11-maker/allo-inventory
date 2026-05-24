"use client";

import { useEffect, useState } from "react";
import axios from "axios";

type Inventory = {
    warehouseId: string;
    warehouseName: string;
    totalStock: number;
    reservedStock: number;
    availableStock: number;
};

type Product = {
    id: string;
    name: string;
    price: number;
    inventories: Inventory[];
};

export default function HomePage() {

    const [products, setProducts] =
        useState<Product[]>([]);

    const [currentTime, setCurrentTime] =
        useState(Date.now());

    const [reservations, setReservations] =
        useState<any[]>([]);

    const [message, setMessage] =
        useState("");

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    async function fetchProducts() {

        try {

            const response =
                await axios.get(
                    "/api/products"
                );

            setProducts(response.data);

        } catch (error) {

            console.error(error);

        } finally {

            setLoading(false);
        }
    }
    const fetchReservations = async () => {

        const response = await fetch(
            "/api/reservations/all"
        );

        const data = await response.json();

        setReservations(data);
    };

    const expireReservations = async () => {

        try {

            const response = await fetch(
                "/api/reservations/expire",
                {
                    method: "POST",
                }
            );

            if (!response.ok) {

                console.log(
                    "Expire API failed"
                );

                return;
            }

            fetchProducts();

            fetchReservations();

        } catch (error) {

            console.log(
                "Expire check skipped"
            );
        }
    };

    useEffect(() => {

        fetchProducts();

        fetchReservations();

        expireReservations();

        const interval = setInterval(() => {

            expireReservations();

        }, 10000);

        const timer = setInterval(() => {

            setCurrentTime(Date.now());

        }, 1000);

        return () => {

            clearInterval(interval);

            clearInterval(timer);
        };

    }, []);

    if (loading) {

        return (
            <div className="p-10 text-xl">
                Loading products...
            </div>
        );
    }

    const handleReserve = async (
        productId: string,
        warehouseId: string
    ) => {

        setLoading(true);

        setError("");

        try {

            const response = await fetch(
                "/api/reservations",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify({
                        productId,
                        warehouseId,
                        quantity: 1,
                    }),
                }
            );

            const data =
                await response.json();

            console.log(data);

            if (!response.ok) {

                throw new Error(
                    data.error ||
                    "Reservation failed"
                );
            }

            setMessage(
                "Stock Reserved Successfully!"
            );

            fetchProducts();

            fetchReservations();

        } catch (error) {

            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong!"
            );

        } finally {

            setLoading(false);
        }
    };

    const handleRelease = async (
        warehouseId: string
    ) => {

        const reservation =
            reservations.find(
                (reservation) =>
                    reservation.warehouseId ===
                    warehouseId
            );

        if (!reservation) {

            setMessage("No reservation found");

            return;
        }

        await fetch(
            "/api/reservations/release",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    reservationId: reservation.id,
                }),
            }
        );

        setMessage("Reservation Released!");

        fetchProducts();

        fetchReservations();
    };

    const handlePurchase = async (
        warehouseId: string
    ) => {

        const reservation =
            reservations.find(
                (reservation) =>
                    reservation.warehouseId ===
                    warehouseId
            );

        if (!reservation) {

            setMessage("No reservation found");

            return;
        }

        await fetch(
            "/api/reservations/confirm",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/json",
                },
                body: JSON.stringify({
                    reservationId:
                    reservation.id,
                }),
            }
        );

        setMessage("Purchase Confirmed!");

        fetchProducts();

        fetchReservations();
    };

    return (

        <main className="min-h-screen bg-[#f5f7fb] p-10">

            <h1 className="text-5xl font-extrabold text-slate-800 mb-10 tracking-tight">
                {message && (

                    <div className="mb-6 bg-green-100 text-green-700 px-4 py-3 rounded-xl">

                        {message}

                    </div>
                )}
                {error && (

                    <div className="mb-6 bg-red-100 text-red-700 px-4 py-3 rounded-xl">

                        {error}

                    </div>
                )}
                Inventory Reservation System
            </h1>


            <div className="bg-white rounded-3xl shadow-md hover:shadow-xl transition-all duration-300 p-8 border border-gray-100">

                {products.map((product) => (

                    <div
                        key={product.id}
                        className="border border-gray-200 rounded-2xl p-6 bg-slate-50 hover:bg-white transition"
                    >

                        <h2 className="text-4xl font-bold text-slate-800 mb-3">
                            {product.name}
                        </h2>

                        <p className="text-2xl font-semibold text-blue-600 mb-6">
                            ₹ {product.price}
                        </p>

                        <div className="space-y-4">

                            {product.inventories.map((inventory) => (

                                <div
                                    key={inventory.warehouseId}
                                    className="border border-gray-200 rounded-2xl p-5 bg-gray-50"
                                >

                                    <h3 className="font-semibold">
                                        {inventory.warehouseName}
                                    </h3>

                                    <p>
                                        Total Stock:
                                        {" "}
                                        {inventory.totalStock}
                                    </p>

                                    <p>
                                        Reserved:
                                        {" "}
                                        {inventory.reservedStock}
                                    </p>

                                    <p>
                                        Available:
                                        {" "}
                                        {inventory.availableStock}
                                    </p>

                                    <button
                                        onClick={() =>
                                            handleReserve(
                                                product.id,
                                                inventory.warehouseId
                                            )
                                        }
                                        disabled={
                                            inventory.availableStock <= 0 ||
                                            loading
                                        }
                                        className={`mt-3 px-5 py-3 rounded-xl text-white bg-slate-900 hover:bg-slate-700 transition-all duration-200 shadow-sm ${
                                            inventory.availableStock <= 0
                                                ? "bg-gray-400 cursor-not-allowed"
                                                : "bg-black hover:bg-gray-800"
                                        }`}
                                    >
                                        {loading
                                            ? "Processing..."
                                            : inventory.availableStock <= 0
                                                ? "Out of Stock"
                                                : "Reserve"}
                                    </button>
                                    <button
                                        onClick={() =>
                                            handleRelease(
                                                inventory.warehouseId
                                            )
                                        }
                                        className="mt-3 px-5 py-3 rounded-xl text-white bg-rose-500 hover:bg-rose-400 transition-all duration-200 shadow-sm"
                                    >
                                        Release
                                    </button>
                                    <button
                                        onClick={() =>
                                            handlePurchase(
                                                inventory.warehouseId
                                            )
                                        }
                                        className="mt-3 px-5 py-3 rounded-xl text-white bg-emerald-500 hover:bg-emerald-400 transition-all duration-200 shadow-sm"
                                    >
                                        Purchase
                                    </button>

                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition">

                <h2 className="inline-block px-4 py-1 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-700">
                    Active Reservations
                </h2>

                <div className="space-y-4">

                    {reservations.map((reservation) => (

                        <div
                            key={reservation.id}
                            className="bg-white p-4 rounded-xl shadow"
                        >

                            <p>

                                Status:

                                {" "}

                                <span
                                    className={`px-3 py-1 rounded-full text-white text-sm font-semibold ${
                                        reservation.status === "CONFIRMED"
                                            ? "bg-green-500"
                                            : reservation.status === "RELEASED"
                                                ? "bg-red-500"
                                                : reservation.status === "PURCHASED"
                                                    ? "bg-blue-500"
                                                    : "bg-gray-500"
                                    }`}
                                >
    {reservation.status}
  </span>

                            </p>

                            <p>
                                Status:
                                {" "}
                                {reservation.status}
                            </p>

                            <p>
                                Expires In:
                                {" "}
                                {Math.max(
                                    0,
                                    Math.floor(
                                        (
                                            new Date(
                                                reservation.expiresAt
                                            ).getTime()
                                            - currentTime
                                        ) / 1000
                                    )
                                )}
                                s
                            </p>

                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}