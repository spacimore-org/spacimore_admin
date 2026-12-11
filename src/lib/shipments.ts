export const shipmentStatuses = [
  "awaiting_vendor",
  "ready_for_pickup",
  "assigned",
  "picked_up",
  "in_transit",
  "delivered",
  "delivery_failed",
  "returned",
] as const;

export type ShipmentStatus = (typeof shipmentStatuses)[number];
export const deliveryMethods = ["vendor", "spacimore", "third_party"] as const;
export type DeliveryMethod = (typeof deliveryMethods)[number];

export type ShipmentListItem = {
  id: string;
  order_id: string;
  vendor_id: string;
  vendor_name: string;
  seller_type: string;
  tracking_number: string;
  delivery_method: DeliveryMethod;
  delivery_partner_id: string | null;
  delivery_partner_name: string | null;
  status: ShipmentStatus;
  delivery_fee_kobo: number;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
};

export type ShipmentListResult = {
  items: ShipmentListItem[];
  total_count: number;
  page: number;
  page_size: number;
};

export type ShipmentDetail = ShipmentListItem & {
  order_status: string;
  payment_status: string;
  carrier_tracking_number: string | null;
  tracking_url: string | null;
  pickup_address: unknown | null;
  delivery_address: unknown | null;
  estimated_delivery_date: string | null;
  created_by: string | null;
  items: { order_item_id: string; product_name: string; quantity: number }[];
  events: {
    id: string;
    status: ShipmentStatus;
    description: string;
    created_by: string | null;
    created_at: string;
  }[];
  audit_history: {
    action: string;
    actor_email: string | null;
    details: Record<string, unknown>;
    created_at: string;
  }[];
};

export type DeliveryPartner = {
  id: string;
  company_name: string;
  contact_person: string;
  phone: string;
  email: string | null;
  service_coverage: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type OrderShipmentPlan = {
  order: {
    id: string;
    status: string;
    payment_status: string;
    stock_conflict: boolean;
    can_create: boolean;
    created_at: string;
  };
  vendors: {
    vendor_id: string;
    vendor_name: string;
    seller_type: string;
    item_count: number;
    items: { product_name: string; quantity: number }[];
    shipment_id: string | null;
    shipment_status: string | null;
  }[];
  unassigned_item_count: number;
  delivery_partners: { id: string; company_name: string }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): value is string {
  return typeof value === "string";
}

function nullableString(value: unknown): value is string | null {
  return value === null || stringValue(value);
}

function numberValue(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function isShipmentStatus(value: unknown): value is ShipmentStatus {
  return typeof value === "string" && shipmentStatuses.some((status) => status === value);
}

function isDeliveryMethod(value: unknown): value is DeliveryMethod {
  return typeof value === "string" && deliveryMethods.some((method) => method === value);
}

function parseShipmentListItem(value: unknown): ShipmentListItem | null {
  if (
    !isRecord(value)
    || !stringValue(value.id)
    || !stringValue(value.order_id)
    || !stringValue(value.vendor_id)
    || !stringValue(value.vendor_name)
    || !stringValue(value.seller_type)
    || !stringValue(value.tracking_number)
    || !isDeliveryMethod(value.delivery_method)
    || !nullableString(value.delivery_partner_id)
    || !nullableString(value.delivery_partner_name)
    || !isShipmentStatus(value.status)
    || !numberValue(value.delivery_fee_kobo)
    || !stringValue(value.created_at)
    || !stringValue(value.updated_at)
    || !nullableString(value.delivered_at)
  ) {
    return null;
  }

  return {
    id: value.id,
    order_id: value.order_id,
    vendor_id: value.vendor_id,
    vendor_name: value.vendor_name,
    seller_type: value.seller_type,
    tracking_number: value.tracking_number,
    delivery_method: value.delivery_method,
    delivery_partner_id: value.delivery_partner_id,
    delivery_partner_name: value.delivery_partner_name,
    status: value.status,
    delivery_fee_kobo: value.delivery_fee_kobo,
    created_at: value.created_at,
    updated_at: value.updated_at,
    delivered_at: value.delivered_at,
  };
}

export function parseShipmentListResult(value: unknown): ShipmentListResult | null {
  if (
    !isRecord(value)
    || !Array.isArray(value.items)
    || !numberValue(value.total_count)
    || !numberValue(value.page)
    || !numberValue(value.page_size)
  ) {
    return null;
  }
  const items = value.items.map(parseShipmentListItem);
  if (items.some((item) => item === null)) return null;
  return {
    items: items.filter((item): item is ShipmentListItem => item !== null),
    total_count: value.total_count,
    page: value.page,
    page_size: value.page_size,
  };
}

function parseShipmentItem(value: unknown): ShipmentDetail["items"][number] | null {
  if (!isRecord(value) || !stringValue(value.order_item_id) || !stringValue(value.product_name) || !numberValue(value.quantity)) {
    return null;
  }
  return {
    order_item_id: value.order_item_id,
    product_name: value.product_name,
    quantity: value.quantity,
  };
}

function parseShipmentEvent(value: unknown): ShipmentDetail["events"][number] | null {
  if (
    !isRecord(value)
    || !stringValue(value.id)
    || !isShipmentStatus(value.status)
    || !stringValue(value.description)
    || !nullableString(value.created_by)
    || !stringValue(value.created_at)
  ) {
    return null;
  }
  return {
    id: value.id,
    status: value.status,
    description: value.description,
    created_by: value.created_by,
    created_at: value.created_at,
  };
}

function parseShipmentAuditEntry(value: unknown): ShipmentDetail["audit_history"][number] | null {
  if (
    !isRecord(value)
    || !stringValue(value.action)
    || !nullableString(value.actor_email)
    || !isRecord(value.details)
    || !stringValue(value.created_at)
  ) {
    return null;
  }
  return {
    action: value.action,
    actor_email: value.actor_email,
    details: value.details,
    created_at: value.created_at,
  };
}

export function parseShipmentDetail(value: unknown): ShipmentDetail | null {
  const base = parseShipmentListItem(value);
  if (
    !base
    || !isRecord(value)
    || !stringValue(value.order_status)
    || !stringValue(value.payment_status)
    || !(value.pickup_address === null || isRecord(value.pickup_address))
    || !(value.delivery_address === null || isRecord(value.delivery_address))
    || !nullableString(value.estimated_delivery_date)
    || !nullableString(value.created_by)
    || !Array.isArray(value.items)
    || !Array.isArray(value.events)
    || !Array.isArray(value.audit_history)
  ) {
    return null;
  }

  const carrierTrackingNumber = value.carrier_tracking_number ?? null;
  const trackingUrl = value.tracking_url ?? null;
  if (!nullableString(carrierTrackingNumber) || !nullableString(trackingUrl)) return null;

  const items = value.items.map(parseShipmentItem);
  const events = value.events.map(parseShipmentEvent);
  const auditHistory = value.audit_history.map(parseShipmentAuditEntry);
  if (
    items.some((item) => item === null)
    || events.some((event) => event === null)
    || auditHistory.some((event) => event === null)
  ) return null;

  return {
    ...base,
    order_status: value.order_status,
    payment_status: value.payment_status,
    carrier_tracking_number: carrierTrackingNumber,
    tracking_url: trackingUrl,
    pickup_address: value.pickup_address,
    delivery_address: value.delivery_address,
    estimated_delivery_date: value.estimated_delivery_date,
    created_by: value.created_by,
    items: items.filter((item): item is ShipmentDetail["items"][number] => item !== null),
    events: events.filter((event): event is ShipmentDetail["events"][number] => event !== null),
    audit_history: auditHistory.filter((event): event is ShipmentDetail["audit_history"][number] => event !== null),
  };
}

function parseDeliveryPartner(value: unknown): DeliveryPartner | null {
  if (
    !isRecord(value)
    || !stringValue(value.id)
    || !stringValue(value.company_name)
    || !stringValue(value.contact_person)
    || !stringValue(value.phone)
    || !nullableString(value.email)
    || !stringValue(value.service_coverage)
    || typeof value.is_active !== "boolean"
    || !stringValue(value.created_at)
    || !stringValue(value.updated_at)
  ) {
    return null;
  }
  return {
    id: value.id,
    company_name: value.company_name,
    contact_person: value.contact_person,
    phone: value.phone,
    email: value.email,
    service_coverage: value.service_coverage,
    is_active: value.is_active,
    created_at: value.created_at,
    updated_at: value.updated_at,
  };
}

export function parseDeliveryPartners(value: unknown): DeliveryPartner[] | null {
  if (!Array.isArray(value)) return null;
  const partners = value.map(parseDeliveryPartner);
  if (partners.some((partner) => partner === null)) return null;
  return partners.filter((partner): partner is DeliveryPartner => partner !== null);
}

function parseOrderShipmentVendor(value: unknown): OrderShipmentPlan["vendors"][number] | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null;
  const { vendor_id, vendor_name, seller_type, item_count, shipment_id, shipment_status } = value;
  if (
    !stringValue(vendor_id)
    || !stringValue(vendor_name)
    || !stringValue(seller_type)
    || !numberValue(item_count)
    || !nullableString(shipment_id)
    || !nullableString(shipment_status)
  ) {
    return null;
  }
  const items = value.items.map((item) => {
    if (!isRecord(item) || !stringValue(item.product_name) || !numberValue(item.quantity)) return null;
    return { product_name: item.product_name, quantity: item.quantity };
  });
  if (items.some((item) => item === null)) return null;
  return {
    vendor_id,
    vendor_name,
    seller_type,
    item_count,
    items: items.filter((item): item is NonNullable<typeof item> => item !== null),
    shipment_id,
    shipment_status,
  };
}

function parseOrderShipmentPartner(value: unknown): OrderShipmentPlan["delivery_partners"][number] | null {
  if (!isRecord(value) || !stringValue(value.id) || !stringValue(value.company_name)) return null;
  return { id: value.id, company_name: value.company_name };
}

export function parseOrderShipmentPlan(value: unknown): OrderShipmentPlan | null {
  if (
    !isRecord(value)
    || !isRecord(value.order)
    || !stringValue(value.order.id)
    || !stringValue(value.order.status)
    || !stringValue(value.order.payment_status)
    || typeof value.order.stock_conflict !== "boolean"
    || typeof value.order.can_create !== "boolean"
    || !stringValue(value.order.created_at)
    || !Array.isArray(value.vendors)
    || !numberValue(value.unassigned_item_count)
    || !Array.isArray(value.delivery_partners)
  ) {
    return null;
  }

  const parsedVendors = value.vendors.map(parseOrderShipmentVendor);
  const partners = value.delivery_partners.map(parseOrderShipmentPartner);
  if (
    parsedVendors.some((vendor) => vendor === null)
    || partners.some((partner) => partner === null)
  ) {
    return null;
  }

  return {
    order: {
      id: value.order.id,
      status: value.order.status,
      payment_status: value.order.payment_status,
      stock_conflict: value.order.stock_conflict,
      can_create: value.order.can_create,
      created_at: value.order.created_at,
    },
    vendors: parsedVendors.filter((vendor): vendor is NonNullable<typeof vendor> => vendor !== null),
    unassigned_item_count: value.unassigned_item_count,
    delivery_partners: partners.filter(
      (partner): partner is OrderShipmentPlan["delivery_partners"][number] => partner !== null,
    ),
  };
}

export function getShipmentStatusTransitions(status: ShipmentStatus): ShipmentStatus[] {
  const transitions: Record<ShipmentStatus, ShipmentStatus[]> = {
    awaiting_vendor: ["ready_for_pickup", "assigned", "in_transit"],
    ready_for_pickup: ["assigned", "picked_up", "in_transit", "delivery_failed"],
    assigned: ["picked_up", "delivery_failed"],
    picked_up: ["in_transit", "delivery_failed"],
    in_transit: ["delivered", "delivery_failed", "returned"],
    delivered: [],
    delivery_failed: ["assigned", "picked_up", "in_transit", "returned"],
    returned: [],
  };
  return transitions[status];
}
