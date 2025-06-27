// app/api/products/[productId]/interest/route.ts
import { db } from "@/db";
import { products, productInterestedUsers, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/options";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: { productId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const userId = session.user.id;
    const productId = params.productId;

    // 1️⃣ Get product and ensure it exists
    const [product] = await db
      .select({ sellerId: products.sellerId })
      .from(products)
      .where(eq(products.id, productId));

    if (!product) {
      return new NextResponse("Product not found", { status: 404 });
    }

    if (product.sellerId === userId) {
      return new NextResponse(
        "Cannot express interest in your own product",
        { status: 400 }
      );
    }

    // 2️⃣ Check if user already interested
    const [existingInterest] = await db
      .select()
      .from(productInterestedUsers)
      .where(and(
        eq(productInterestedUsers.productId, productId),
        eq(productInterestedUsers.userId, userId)
      ));

    // 3️⃣ Toggle interest
    if (existingInterest) {
      // Remove interest
      await db
        .delete(productInterestedUsers)
        .where(and(
          eq(productInterestedUsers.productId, productId),
          eq(productInterestedUsers.userId, userId)
        ));
    } else {
      // Add interest
      await db.insert(productInterestedUsers).values({
        productId,
        userId
      });
    }

    // 4️⃣ Return updated list of interested users
    const interestedUsers = await db
      .select({
        id: users.id,
        username: users.username
      })
      .from(productInterestedUsers)
      .innerJoin(users, eq(productInterestedUsers.userId, users.id))
      .where(eq(productInterestedUsers.productId, productId));

    return NextResponse.json({
      productId,
      interestedUsers
    });

  } catch (error) {
    console.error("[PRODUCT_INTEREST_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
