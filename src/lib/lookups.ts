import type { BootstrapPayload, Lease, Room } from "./types";
import { daysUntil } from "./format";

export function buildingName(data: BootstrapPayload, buildingId: string) {
  return data.buildings.find((b) => b.id === buildingId)?.name ?? buildingId;
}

export function roomLabel(data: BootstrapPayload, roomId: string) {
  const room = data.rooms.find((r) => r.id === roomId);
  if (!room) return roomId;
  return `${buildingName(data, room.buildingId)} ${room.roomNo}`;
}

export function tenantName(data: BootstrapPayload, tenantId: string) {
  return data.tenants.find((t) => t.id === tenantId)?.name ?? tenantId;
}

export function leaseOfRoom(data: BootstrapPayload, roomId: string): Lease | undefined {
  return data.leases.find((l) => l.roomId === roomId && !["已解約", "已封存"].includes(l.status));
}

export function roomOfLease(data: BootstrapPayload, lease: Lease): Room | undefined {
  return data.rooms.find((r) => r.id === lease.roomId);
}

export function renewalFlag(endDate: string, today: string): "30" | "60" | null {
  const d = daysUntil(endDate, today);
  if (d < 0) return null;
  if (d <= 30) return "30";
  if (d <= 60) return "60";
  return null;
}

export function partnerName(data: BootstrapPayload, partnerId: string) {
  return data.partners.find((p) => p.id === partnerId)?.name ?? partnerId;
}
