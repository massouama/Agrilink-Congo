import Link from "next/link";
import { CheckCircle, Clock } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Paiement en cours" };

interface Props {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ transaction_id?: string }>;
}

export default async function PaymentSuccessPage({ params, searchParams }: Props) {
  const { orderId } = await params;
  const { transaction_id } = await searchParams;

  return (
    <div className="max-w-md mx-auto text-center py-16 space-y-6">
      <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto">
        <Clock className="w-10 h-10 text-amber-500" />
      </div>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Paiement en cours de validation</h1>
        <p className="text-gray-500 mt-2 text-sm leading-relaxed">
          Votre paiement mobile a été soumis. La confirmation arrive dans quelques secondes à quelques minutes selon votre opérateur.
        </p>
        {transaction_id && (
          <p className="text-xs text-gray-400 mt-3 font-mono bg-gray-50 px-3 py-1.5 rounded-lg inline-block">
            Réf : {transaction_id}
          </p>
        )}
      </div>

      <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-left space-y-2">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800 font-medium">Votre commande est confirmée</p>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800 font-medium">Votre paiement est en cours de traitement</p>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
          <p className="text-sm text-amber-700 font-medium">Mise à jour de la facture dans quelques instants</p>
        </div>
      </div>

      <Link
        href={`/dashboard/checkout/${orderId}`}
        className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-colors"
      >
        Voir ma commande
      </Link>
    </div>
  );
}
