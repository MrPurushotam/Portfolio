import jwt from 'jsonwebtoken';
import { serialize } from 'cookie';
import { getJwtSecret, isAdminLogin } from '@/lib/session';


export const POST = async (req) => {
    try {
        const JWT_SECRET = getJwtSecret();
        if (!JWT_SECRET) {
            throw new Error("NEXT_JWT_SECRET must be set to a private value.");
        }

        const body = await req.json();
        const { email, password } = body;

        if (isAdminLogin(email, password)) {
            const userId = email;
            const role = "admin";

            const token = jwt.sign({ id: userId, role }, JWT_SECRET,{expiresIn:'1h'});

            const headers = new Headers();
            headers.append('Set-Cookie', serialize('session_token', token, {
                httpOnly: true,
                path: '/',
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
                maxAge: 60 * 60 // 1 hour
            }));

            return new Response(JSON.stringify({ message: "Logged in.", success: true }), {
                status: 200,
                headers
            });
        }

        return new Response(JSON.stringify({ message: "Invalid Credentials.", success: false }), {
            status: 401
        });

    } catch (error) {
        console.log("Error occurred while logging in.", error.message);

        return new Response(JSON.stringify({ message: "Error occurred while logging in.", error: error.message, success: false }), {
            status: 500
        });
    }
};
