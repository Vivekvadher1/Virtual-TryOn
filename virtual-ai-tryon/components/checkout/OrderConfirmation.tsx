"use client";

import Link from "next/link";
import { useRef } from "react";
import { FiArrowRight, FiCheck, FiPackage, FiMapPin } from "react-icons/fi";
import { formatInr } from "@/utils/pricing";
import { gsap, useGSAP } from "@/lib/gsap";

export interface ShippingAddressData {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface PlacedOrderData {
  orderNumber: string;
  totalAmount: number;
  paymentMethod: string;
  status: string;
  shippingAddress: ShippingAddressData;
}

interface OrderConfirmationProps {
  order: PlacedOrderData;
}

export default function OrderConfirmation({ order }: OrderConfirmationProps) {
  const pageRef = useRef<HTMLElement>(null);
  const { shippingAddress: addr } = order;

  useGSAP(
    () => {
      const timeline = gsap.timeline({
        defaults: { ease: "power3.out" },
      });

      timeline
        .fromTo(
          ".checkout-confirmation-mark",
          { scale: 0.65, opacity: 0, rotation: -12 },
          {
            scale: 1,
            opacity: 1,
            rotation: 0,
            duration: 0.7,
          },
        )
        .fromTo(
          ".checkout-confirmation-content",
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.1,
          },
          "-=0.35",
        );
    },
    { scope: pageRef },
  );

  return (
    <main className="checkout-page checkout-page--confirmation" ref={pageRef}>
      <section className="checkout-confirmation">
        <div className="checkout-confirmation-mark">
          <FiCheck aria-hidden="true" />
        </div>

        <div className="checkout-confirmation-content">
          <span className="checkout-overline">ORDER SUCCESSFULLY PLACED</span>
          <h1>Thank you, {addr.fullName}.</h1>
          <p className="checkout-confirmation-intro">
            Your next favourite look is one step closer. We’ve received your
            order and are getting it ready.
          </p>
        </div>

        <div className="checkout-confirmation-order checkout-confirmation-content">
          <span>ORDER REFERENCE</span>
          <strong>{order.orderNumber}</strong>
        </div>

        <div className="checkout-confirmation-details checkout-confirmation-content">
          <div>
            <span>Order total</span>
            <strong>{formatInr(order.totalAmount)}</strong>
          </div>
          <div>
            <span>Payment method</span>
            <strong>{order.paymentMethod}</strong>
          </div>
          <div>
            <span>Order status</span>
            <strong className="checkout-confirmation-status">
              {order.status}
            </strong>
          </div>
        </div>

        <div className="checkout-confirmation-address checkout-confirmation-content">
          <div className="checkout-confirmation-address-heading">
            <FiMapPin aria-hidden="true" />
            <strong>Delivery address</strong>
          </div>
          <p>
            {addr.fullName}
            <br />
            {addr.addressLine1}
            {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
            <br />
            {addr.city}, {addr.state} - {addr.postalCode}
            <br />
            {addr.phone}
          </p>
        </div>

        <div className="checkout-actions-row checkout-confirmation-content">
          <Link href="/order" className="checkout-primary-btn">
            <FiPackage aria-hidden="true" />
            View my orders
            <FiArrowRight aria-hidden="true" />
          </Link>

          <Link href="/explore" className="checkout-secondary-btn">
            Continue shopping
          </Link>
        </div>
      </section>
    </main>
  );
}
