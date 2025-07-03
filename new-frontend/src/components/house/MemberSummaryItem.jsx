import React from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import FormatTaka from "@/components/ui/FormatTaka";

const MemberSummaryItem = ({ member, getInitials }) => {
  return (
    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
      <div className="flex items-center space-x-3">
        <Avatar className="h-8 w-8">
          <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium">{member.name}</p>
          <p className="text-sm text-gray-500">{member.email}</p>
        </div>
      </div>
      <div className="text-right">
        <p className={`font-semibold ${member.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {member.balance >= 0 ? '+' : ''}<FormatTaka amount={member.balance} />
        </p>
        <p className="text-sm text-gray-500">
          {member.balance >= 0 ? 'Will receive' : 'Owes'}
        </p>
      </div>
    </div>
  );
};

export default MemberSummaryItem; 