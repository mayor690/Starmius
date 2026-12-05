"use client";

import { useEffect } from "react";
import { useCart } from "./cart-provider";

/** Takes the items just paid for out of the bag. Anything not in the order stays saved. */
export function ClearCart({ slugs }: { slugs: string[] }) {
  const { removeMany, hydrated } = useCart();
  const key = slugs.join(",");
  useEffect(() => {
    if (hydrated && key) removeMany(key.split(","));
  }, [hydrated, key, removeMany]);
  return null;
}
