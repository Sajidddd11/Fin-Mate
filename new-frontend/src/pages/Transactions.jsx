import React from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { TransactionManager } from "@/components/transactions/TransactionManager";

const Transactions = () => {
  return (
    <ResponsiveLayout>
      <TransactionManager />
    </ResponsiveLayout>
  );
};

export default Transactions;
