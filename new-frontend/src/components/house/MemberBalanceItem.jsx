import React from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency } from "@/lib/utils";
import FormatTaka from "@/components/ui/FormatTaka";

const MemberBalanceItem = ({ member, getInitials }) => {
  return (
    <GlassCard>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Avatar>
            <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-medium">{member.name}</h3>
            <p className="text-sm text-gray-500">{member.email}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-semibold">Paid: <FormatTaka amount={member.expenses} /></p>
          <p className={`text-sm ${member.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            Net Balance: {member.balance >= 0 ? '+' : ''}<FormatTaka amount={member.balance} />
          </p>
        </div>
      </div>
    </GlassCard>
  );
};

export default MemberBalanceItem; 