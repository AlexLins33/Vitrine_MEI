import Link from "next/link";
import Image from "next/image";
import {
  BadgeCheck,
  MapPin,
  Tag,
  Clock,
  MessageCircle,
  ArrowRight,
  Store,
} from "lucide-react";
import type { PublicBusinessCard } from "@/modules/directory/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function BusinessCard({ business }: { business: PublicBusinessCard }) {
  return (
    <Card className="flex flex-col justify-between overflow-hidden">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-start gap-3">
            {business.logoUrl ? (
              <Image
  src={business.logoUrl}
  alt={`Logo ${business.tradeName}`}
  width={56}
  height={56}
  className="h-14 w-14 shrink-0 rounded-lg border object-cover bg-muted"
/>
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <Store className="h-6 w-6" />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base leading-snug line-clamp-2">
                  <Link
                    href={`/mei/${business.slug}`}
                    className="hover:underline"
                  >
                    {business.tradeName}
                  </Link>
                </CardTitle>
              </div>
              <Badge
                variant="secondary"
                className="inline-flex items-center gap-1 text-[11px]"
              >
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                MEI Verificado
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-0">
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              {business.categoryName}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {business.neighborhoodName}
            </span>
          </div>

          <p className="text-sm text-muted-foreground line-clamp-3">
            {business.description}
          </p>

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{business.openingHours}</span>
          </p>
        </CardContent>
      </div>

      <CardFooter className="flex gap-2 border-t pt-3">
        <Button
          size="sm"
          className="flex-1"
          nativeButton={false}
          render={
            <a
              href={`/api/go/whatsapp/${business.id}`}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          <MessageCircle className="mr-1.5 h-4 w-4" />
          WhatsApp
        </Button>

        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={`/mei/${business.slug}`} />}
        >
          Detalhes
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}