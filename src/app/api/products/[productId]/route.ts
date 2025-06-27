// src/app/api/products/[productId]/route.ts

import { db } from '@/db';
import { products, users, productInterestedUsers } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';

// — GET /api/products/[productId] —
export async function GET(
  req: Request,
  { params }: { params: { productId: string } }
) {
  try {
    const { productId } = params;
    if (!productId) {
      return new NextResponse('Product ID required', { status: 400 });
    }

    // 1️⃣ Flat select product + seller fields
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
        createdAt: products.createdAt,
        sellerId: products.sellerId,
        sellerUsername: users.username,
        sellerImage: users.image,
        sellerMobileNumber: users.mobileNumber,
        sellerHostel: users.hostel,
      })
      .from(products)
      .leftJoin(users, eq(products.sellerId, users.id))
      .where(eq(products.id, productId));

    const row = rows[0];
    if (!row) {
      return new NextResponse('Product not found', { status: 404 });
    }

    // 2️⃣ Fetch interested users
    const iuRows = await db
      .select({
        productId: productInterestedUsers.productId,
        userId: productInterestedUsers.userId,
        username: users.username,
      })
      .from(productInterestedUsers)
      .innerJoin(users, eq(productInterestedUsers.userId, users.id))
      .where(eq(productInterestedUsers.productId, productId));

    // 3️⃣ Map interested users
    const interestedUsers = iuRows.map((r) => ({
      id: r.userId,
      username: r.username,
    }));

    // 4️⃣ Reassemble nested JSON
    const result = {
      id:          row.id,
      title:       row.title,
      description: row.description,
      price:       row.price,
      category:    row.category,
      condition:   row.condition,
      hostel:      row.hostel,
      mainImage:   row.mainImage,
      images:      row.images,
      paymentQR:   row.paymentQR,
      createdAt:   row.createdAt,
      seller: {
        id:           row.sellerId,
        username:     row.sellerUsername,
        image:        row.sellerImage,
        mobileNumber: row.sellerMobileNumber,
        hostel:       row.sellerHostel,
      },
      interestedUsers,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('[PRODUCT_GET]', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}

// — PATCH /api/products/[productId] —
export async function PATCH(
  req: Request,
  { params }: { params: { productId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { productId } = params;
    const data = await req.json();

    // Ensure product exists and belongs to this user
    const [prod] = await db
      .select({ sellerId: products.sellerId })
      .from(products)
      .where(eq(products.id, productId));

    if (!prod) {
      return new NextResponse('Product not found', { status: 404 });
    }
    if (prod.sellerId !== session.user.id) {
      return new NextResponse('Unauthorized', { status: 403 });
    }

    // Apply update
    const [updated] = await db
      .update(products)
      .set({ ...data })
      .where(eq(products.id, productId))
      .returning();

    return NextResponse.json(updated);
  } catch (error) {
    console.error('[PRODUCT_PATCH]', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}

// — DELETE /api/products/[productId] —
export async function DELETE(
  req: Request,
  { params }: { params: { productId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { productId } = params;

    // Ensure product exists and belongs to this user
    const [prod] = await db
      .select({ sellerId: products.sellerId })
      .from(products)
      .where(eq(products.id, productId));

    if (!prod) {
      return new NextResponse('Product not found', { status: 404 });
    }
    if (prod.sellerId !== session.user.id) {
      return new NextResponse('Unauthorized', { status: 403 });
    }

    // Delete
    await db
      .delete(products)
      .where(eq(products.id, productId));

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('[PRODUCT_DELETE]', error);
    return new NextResponse('Internal error', { status: 500 });
  }
}
