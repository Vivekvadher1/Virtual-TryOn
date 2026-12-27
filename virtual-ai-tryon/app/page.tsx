"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ExploreCTA from "@/components/common/ExploreCTA";
import FeaturedCategories from "@/components/home/FeaturedCategories";
import Hero from "@/components/home/Hero";
import HomeProducts from "@/components/home/HomeProducts";
import NewArrivals from "@/components/home/NewArrival";
import RecommendedProducts from "@/components/home/RecommendedProducts";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import { getStoredUser, syncSessionWithServerBoot } from "@/utils/auth";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

export default function Home() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let isActive = true;

    async function verifyEntrySession() {
      const hasValidSession = await syncSessionWithServerBoot();
      if (!isActive) return;

      const user = hasValidSession ? getStoredUser() : null;
      if (!user) {
        router.replace("/login");
        return;
      }

      setAuthReady(true);
    }

    verifyEntrySession();

    return () => {
      isActive = false;
    };
  }, [router]);

  if (!authReady) {
    return (
      <main>
        <LoadingSpinner label="Checking session..." />
      </main>
    );
  }

  return (
    <main>
      <Hero />
      <FeaturedCategories />
      <HomeProducts />
      <NewArrivals />
      <RecommendedProducts />
      <WhyChooseUs />
      <ExploreCTA variant="home" />
    </main>
  );
}
