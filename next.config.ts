/** @type {import('next').NextConfig} */
const nextConfig = {
  // O FastAPI usa barra no final em algumas rotas (/users/1/plants/).
  // Sem isto o Next tira a barra e o FastAPI redireciona para a porta 8000,
  // perdendo o token no caminho.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      // mantém a barra final (ex.: /users/1/plants/)
      {
        source: "/api/backend/:path*/",
        destination: "http://127.0.0.1:8000/:path*/",
      },
      {
        source: "/api/backend/:path*",
        destination: "http://127.0.0.1:8000/:path*",
      },
    ];
  },
};

module.exports = nextConfig;
