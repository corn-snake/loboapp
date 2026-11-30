import { NextRequest, NextResponse } from "next/server";
import sb from "@/lib/.env/sb";
import jwt from "jsonwebtoken";
import { jwtSecret } from "@/lib/auth";

interface userreq {
    phash: string;
    matricula: number;
    nombre: string;
};

export const PUT = async (req: NextRequest) => {
    const newuser = await req.json() as userreq | null;
    if (!newuser || newuser.matricula < 2000000000 || newuser.matricula > ((new Date()).getFullYear()) * 1000000 || newuser.phash.length < 128) return new Response("Malformed.", { status: 400 })

    const rs = await sb.schema("public").from("students").insert({...newuser, foto: null, status: false}).select("id:matricula, name:nombre");

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse(JSON.stringify({
        ...(rs.data[0]),
        token: jwt.sign({ ...(rs.data[0]), admin: false, staff: false }, jwtSecret(), { expiresIn: "2h" }),
        admin: false,
        staff: false
    }));
};

/*export const DELETE = async (req: NextRequest) => {
    const validPayload = verifyServerSession(req.headers.get("Authorization"));
    if (!validPayload) {
        return new NextResponse(JSON.stringify({ error: "Session expired or invalid token" }), { status: 401 });
    }
    // servidor ya firmó token incluyendo parámetro de 'admin'; si la d.ha corresponde a la entereza del token, todo bien,

    if ((req.nextUrl.searchParams.get("sala")?.length ?? 0) !== 36) return new Response("Malformed.", { status: 400 })

    const rs = await sb.schema("public").from("salas").update({down: true}).eq("sid", req.nextUrl.searchParams.get("sala"));

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse("ok");
};*/