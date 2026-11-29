import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import sb from "@/lib/.env/sb";

export const PUT = async (req: NextRequest) => {
    const auth = requireAdmin(req.headers.get("Authorization"));
    if (auth.error) return auth.error;

    if ((req.nextUrl.searchParams.get("sala")?.length ?? 0) !== 36) return new Response("Malformed.", { status: 400 })

    const rs = await sb.schema("public").from("salas").update({down: false}).eq("sid", req.nextUrl.searchParams.get("sala"));

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse("ok");
};

export const DELETE = async (req: NextRequest) => {
    const auth = requireAdmin(req.headers.get("Authorization"));
    if (auth.error) return auth.error;

    if ((req.nextUrl.searchParams.get("sala")?.length ?? 0) !== 36) return new Response("Malformed.", { status: 400 })

    const rs = await sb.schema("public").from("salas").update({down: true}).eq("sid", req.nextUrl.searchParams.get("sala"));

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse("ok");
};