import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

interface PricedProduct {
  id: string;
  name: string;
  description: string | null;
  price: { toString(): string };
  stock: number;
  unit: string;
  imageUrl: string | null;
  producer: { name: string; city: string | null };
}

export function PriceBoard({
  products,
  detailed = false,
}: {
  products: PricedProduct[];
  detailed?: boolean;
}) {
  return (
    <ul className="figures divide-y divide-gray-200 border-y-2 border-ink">
      {products.map((product) => (
        <li key={product.id}>
          <Link
            href="/auth/register"
            aria-label={`Commander : ${product.name}`}
            className="flex items-center gap-4 px-3 py-4 hover:bg-sun sm:px-4"
          >
            {detailed && product.imageUrl && (
              <img src={product.imageUrl} alt="" className="h-16 w-16 flex-shrink-0 object-cover" />
            )}
            <span className="min-w-0 flex-1">
              <span className="sign block text-2xl leading-tight text-ink">{product.name}</span>
              <span className="block text-sm text-gray-600">
                {product.producer.name}
                {product.producer.city && `, ${product.producer.city}`}
              </span>
              {detailed && product.description && (
                <span className="mt-1 block max-w-prose text-sm text-gray-500">
                  {product.description}
                </span>
              )}
            </span>
            {detailed && (
              <span className="hidden w-36 text-sm text-gray-600 md:block">
                Stock : {product.stock} {product.unit}
              </span>
            )}
            <span className={`flex-shrink-0 text-right ${detailed ? "sm:w-40" : ""}`}>
              <span className="sign block text-3xl leading-none text-ink">
                {formatCurrency(product.price)}
              </span>
              <span className="text-sm text-gray-600">par {product.unit}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
