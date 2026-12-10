import Link from "next/link"

import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireRole } from "@/lib/server-auth"

type SampleTrain = {
  number: string
  name: string
  route: string
  acFareBdt: string
  nonAcFareBdt: string
}

const sampleTrains: SampleTrain[] = [
  {
    number: "T101",
    name: "Intercity 101",
    route: "DAC → CHT",
    acFareBdt: "325.00",
    nonAcFareBdt: "250.00",
  },
  {
    number: "T204",
    name: "Padma Express",
    route: "DAC → RAJ",
    acFareBdt: "410.00",
    nonAcFareBdt: "290.00",
  },
  {
    number: "T309",
    name: "Parabat Express",
    route: "DAC → SYL",
    acFareBdt: "380.00",
    nonAcFareBdt: "275.00",
  },
  {
    number: "T412",
    name: "Subarna Express",
    route: "CHT → DAC",
    acFareBdt: "450.00",
    nonAcFareBdt: "310.00",
  },
  {
    number: "T518",
    name: "Ekota Express",
    route: "DAC → DNJ",
    acFareBdt: "520.00",
    nonAcFareBdt: "360.00",
  },
]

export default async function Page() {
  await requireRole(["operator"])

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <header className="space-y-2">
          <p className="text-sm text-rail-muted">Operations</p>
          <h1 className="text-3xl font-semibold text-rail-ink">Trains</h1>
          <p className="max-w-2xl text-sm text-rail-muted">
            Manage your trains, review route details, or open create and edit
            actions.
          </p>
        </header>

        <Link href="/dashboard/trains/new" className={buttonVariants()}>
          New train
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">Your trains</CardTitle>
          <p className="text-xs text-rail-muted">
            Sample data — live listing, details, update, and delete are not
            wired yet.
          </p>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Train number</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Fares</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleTrains.map((train) => (
                <TableRow key={train.number}>
                  <TableCell className="font-medium tabular-nums">
                    {train.number}
                  </TableCell>
                  <TableCell>{train.name}</TableCell>
                  <TableCell className="tabular-nums">{train.route}</TableCell>
                  <TableCell className="tabular-nums">
                    AC {train.acFareBdt} · NON_AC {train.nonAcFareBdt} BDT
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/dashboard/trains/${train.number}/tickets`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Tickets
                      </Link>
                      <Button type="button" variant="outline" size="sm" disabled>
                        View
                      </Button>
                      <Button type="button" variant="ghost" size="sm" disabled>
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
