FROM oven/bun:1.3.14-slim

# Song search runs yt-dlp; this build carries its own Python.
ADD --chmod=755 https://github.com/yt-dlp/yt-dlp/releases/download/2026.12.12/yt-dlp_linux /usr/local/bin/yt-dlp

WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
# bunfig.toml preloads the bson shim, so the server has to start from this folder.
COPY bunfig.toml tsconfig.json ./
COPY src ./src

ENV NODE_ENV=production
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD bun -e "const r = await fetch('http://localhost:3000/health'); process.exit(r.ok ? 0 : 1)"
CMD ["bun", "src/index.ts"]
