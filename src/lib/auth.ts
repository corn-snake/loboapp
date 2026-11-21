import jwt from "jsonwebtoken";

// Clave para firmar y verificar los tokens. No hay valor por defecto: si falta JWT_SECRET
// cualquiera podría firmar tokens válidos con la clave pública "samplesecretkey".
export const jwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("Falta la variable de entorno JWT_SECRET");
    return secret;
};

export const verifyServerSession = (authHeader: string | null) => {
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    
    const token = authHeader.split(" ")[1];
    
    try {
        const decoded = jwt.verify(token, jwtSecret());
        return decoded;
    } catch (e) {
        // Puede lanzar error por expiración (TokenExpiredError) o por manipulación
        return null;
    }
};

// Para las rutas de administrador: 401 si no hay sesión válida, 403 si la sesión no es de un administrador.
// El campo admin lo firma el servidor al iniciar sesión, así que no se puede alterar sin la clave.
export const requireAdmin = (authHeader: string | null) => {
    const payload = verifyServerSession(authHeader);
    if (!payload) return { error: new Response(JSON.stringify({ error: "Session expired or invalid token" }), { status: 401 }) };
    if (typeof payload !== "object" || payload.admin !== true)
        return { error: new Response(JSON.stringify({ error: "Solo un administrador puede hacer esto" }), { status: 403 }) };
    return { payload };
};
