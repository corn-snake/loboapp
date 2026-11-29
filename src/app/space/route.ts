import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import sb from "@/lib/.env/sb";

interface SpaceRequest {
    tipo: number,
    edif: string,
    cupo: number,
    of_edif: number,
    abre: number,
    cierra: number
};

export const POST = async (req: NextRequest) => {
    const auth = requireAdmin(req.headers.get("Authorization"));
    if (auth.error) return auth.error;

    const b = await req.json() as SpaceRequest;

    const rs = await sb.schema("public").from("salas").insert({...b}).select("sid");

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse(rs.data[0].sid);
};