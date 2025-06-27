// src/app/api/products/route.ts

import { db } from "@/db";
import { products, users, productInterestedUsers } from "@/db/schema";
import { authOptions } from "../auth/[...nextauth]/options";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { and, eq, gte, lte, desc, inArray } from "drizzle-orm";

// Explicit enum-literal type for status
type ProductStatus = "AVAILABLE" | "RESERVED" | "SOLD";

// POST /api/products — Create Product
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const {
      title,
      description,
      price,
      category,
      condition,
      hostel,
      mainImage,
      images,
      paymentQR
    } = await req.json();

    if (!title || !description || !price || !category || !mainImage) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const [user] = await db
      .select({ mobileNumber: users.mobileNumber, hostel: users.hostel })
      .from(users)
      .where(eq(users.id, session.user.id));

    if (!user?.mobileNumber || (!user.hostel && !hostel)) {
      return new NextResponse(
        "Please update your profile with mobile number and hostel information to list products",
        { status: 400 }
      );
    }

    const [newProduct] = await db
      .insert(products)
      .values({
        title,
        description,
        price: parseFloat(price.toString()),
        category,
        condition,
        hostel: hostel || user.hostel,
        mainImage,
        images: images ?? [],
        paymentQR,
        sellerId: session.user.id
      })
      .returning();

    return NextResponse.json(newProduct);
  } catch (error) {
    console.error("[PRODUCTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

// GET /api/products — Get Products with Filters
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const hostel = searchParams.get("hostel");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const sellerId = searchParams.get("sellerId");

    // Build an array of filter predicates
    const filters = [];
    if (category) filters.push(eq(products.category, category));
    if (
      status &&
      (["AVAILABLE", "RESERVED", "SOLD"] as ProductStatus[]).includes(
        status as ProductStatus
      )
    ) {
      filters.push(eq(products.status, status as ProductStatus));
    }
    if (hostel) filters.push(eq(products.hostel, hostel));
    if (sellerId) filters.push(eq(products.sellerId, sellerId));
    if (minPrice) filters.push(gte(products.price, parseFloat(minPrice)));
    if (maxPrice) filters.push(lte(products.price, parseFloat(maxPrice)));

    // 1️⃣ Fetch products + seller info via a flat select
    const rows = await db
      .select({
        id: products.id,
        title: products.title,
        description: products.description,
        price: products.price,
        category: products.category,
        condition: products.condition,
        hostel: products.hostel,
        mainImage: products.mainImage,
        images: products.images,
        paymentQR: products.paymentQR,
        sellerId: products.sellerId,
        createdAt: products.createdAt,
        sellerUsername: users.username,
        sellerImage: users.image,
        sellerMobileNumber: users.mobileNumber,
        sellerHostel: users.hostel,
      })
      .from(products)
      .leftJoin(users, eq(products.sellerId, users.id))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(products.createdAt));

    const productIds = rows.map(r => r.id);

    // 2️⃣ Fetch interested users in one go
    const interestedRows = await db
      .select({
        productId: productInterestedUsers.productId,
        userId: productInterestedUsers.userId,
        username: users.username
      })
      .from(productInterestedUsers)
      .innerJoin(users, eq(productInterestedUsers.userId, users.id))
      .where(inArray(productInterestedUsers.productId, productIds));

    // 3️⃣ Group interested users by productId
    type IU = { id: string; username: string };
    const interestedMap: Record<string, IU[]> = {};
    for (const { productId, userId, username } of interestedRows) {
      if (!interestedMap[productId]) interestedMap[productId] = [];
      interestedMap[productId].push({ id: userId, username });
    }

    // 4️⃣ Reassemble nested JSON
    const result = rows.map(r => ({
      id: r.id,
      title: r.title,
      description: r.description,
      price: r.price,
      category: r.category,
      condition: r.condition,
      hostel: r.hostel,
      mainImage: r.mainImage,
      images: r.images,
      paymentQR: r.paymentQR,
      createdAt: r.createdAt,
      seller: {
        id: r.sellerId,
        username: r.sellerUsername,
        image: r.sellerImage,
        mobileNumber: r.sellerMobileNumber,
        hostel: r.sellerHostel,
      },
      interestedUsers: interestedMap[r.id] || [],
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("[PRODUCTS_GET]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
