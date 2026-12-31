import { setServers } from 'node:dns';

export function configureDnsFromEnvironment(): void {
  const servers = process.env.DNS_SERVERS?.split(',')
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers?.length) {
    setServers(servers);
  }
}
