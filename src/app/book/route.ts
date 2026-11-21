import { NextRequest, NextResponse } from "next/server";
import { verifyServerSession } from "@/lib/auth";
import sb from "@/lib/.env/sb";

interface Yooser {
    id: string
};
interface BookingRequest {
    sala: string,
    day: string,
    from: number,
    to: number
};

export const POST = async (req: NextRequest) => {
    const validPayload = verifyServerSession(req.headers.get("Authorization")) as Yooser;
    if (!validPayload) {
        return new NextResponse(JSON.stringify({ error: "Session expired or invalid token" }), { status: 401 });
    }

    const b = await req.json().catch(() => null) as BookingRequest | null;
    // Solo se toman los campos esperados: el usuario siempre sale del token, nunca del cuerpo.
    if (!b || typeof b.sala !== "string" || b.sala.length !== 36 || typeof b.day !== "string" || !/^\d{4}-\d{1,2}-\d{1,2}$/.test(b.day)
        || !Number.isInteger(b.from) || !Number.isInteger(b.to) || b.from < 0 || b.to > 24 || b.from >= b.to)
        return new Response("Malformed.", { status: 400 });
    const reserva = { user: validPayload.id, sala: b.sala, day: b.day, from: b.from, to: b.to };

    // RF-05: no se permite un horario que se cruce con otra reservación activa del mismo espacio.
    const choque = await sb.schema("public").from("reservas").select("from").eq("sala", reserva.sala).eq("day", reserva.day)
        .eq("cancelled", false).lt("from", reserva.to).gt("to", reserva.from);
    if (choque.error) return new NextResponse(JSON.stringify(choque.error), {status: 500});
    if (choque.data.length) return new NextResponse(JSON.stringify({ error: "Ese horario ya está reservado" }), { status: 409 });

    // Si el mismo usuario había cancelado esa hora, la fila sigue en la tabla (llave única user, sala, from, day):
    // se reactiva en lugar de insertar otra, que antes respondía 500 por llave duplicada.
    const previa = await sb.schema("public").from("reservas").update({ to: reserva.to, cancelled: false })
        .eq("user", reserva.user).eq("sala", reserva.sala).eq("day", reserva.day).eq("from", reserva.from).eq("cancelled", true).select("from");
    if (previa.error) return new NextResponse(JSON.stringify(previa.error), {status: 500});
    if (previa.data.length) return new NextResponse("ok");

    const rs = await sb.schema("public").from("reservas").insert(reserva);

    if (rs.error) return new NextResponse(JSON.stringify(rs.error), {status: 500});

    return new NextResponse("ok");
};

export const DELETE = async (req: NextRequest) => {
    const validPayload = verifyServerSession(req.headers.get("Authorization")) as Yooser;
    if (!validPayload) {
        return new NextResponse(JSON.stringify({ error: "Session expired or invalid token" }), { status: 401 });
    }

    if (((req.nextUrl.searchParams.get("sala")?.length ?? 0) !== 36) || ((req.nextUrl.searchParams.get("date")?.length ?? 0) !== 10) || ((req.nextUrl.searchParams.get("from")?.length ?? 0) < 1)) return new Response("Malformed.", { status: 400 });

    const sala = req.nextUrl.searchParams.get("sala"),
        day = req.nextUrl.searchParams.get("date"),
        from = req.nextUrl.searchParams.get("from");

    const d = await sb.schema("public").from("reservas").update({cancelled: true}).eq("user", validPayload.id).eq("day", day).eq("from", from).eq("sala", sala);

    if (d.error) return new NextResponse(JSON.stringify(d.error), {status: 500});

    return new NextResponse("ok");
};