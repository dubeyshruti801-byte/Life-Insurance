'use client';
import { useParams } from 'next/navigation';
import { ClaimRegisterForm } from '@/components/claims/ClaimRegisterForm';

export default function PolicyClaimPage() {
  const { id } = useParams();
  return <ClaimRegisterForm fixedPolicyId={id} />;
}
