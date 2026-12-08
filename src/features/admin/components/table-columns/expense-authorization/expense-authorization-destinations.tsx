import { ColumnDef } from "@tanstack/react-table";

// money on the EA is naira (it showed "$")
const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Define the destination interface based on API response
interface IDestination {
    id: string;
    project: {
        id: string;
        project_id: string;
        title: string;
        status: string;
    };
    city: string;
    state: string;
    arrival_date: string;
    departure_date: string;
    purpose: string;
    accommodation_required: boolean;
    transport_required: boolean;
    travel_fee: {
        id: string;
        lodging: string;
        meals: string;
        number_of_nights: number;
        interstate: string;
        airport_taxi: string;
        car_hire: string;
    }[];
}

export const expenseAuthorizationDestinationColumns: ColumnDef<IDestination>[] = [
    {
        header: "Project",
        id: "project",
        accessorFn: ({ project }) => project?.title || "N/A",
        size: 200,
    },
    {
        header: "Destination",
        id: "destination",
        accessorFn: ({ city, state }) => `${city}, ${state}`,
        size: 150,
    },
    {
        header: "Purpose",
        accessorKey: "purpose",
        size: 200,
    },
    {
        header: "Arrival Date",
        accessorKey: "arrival_date",
        size: 120,
    },
    {
        header: "Departure Date", 
        accessorKey: "departure_date",
        size: 120,
    },
    {
        header: "Accommodation",
        id: "accommodation",
        accessorFn: ({ accommodation_required }) => accommodation_required ? "Yes" : "No",
        size: 120,
    },
    {
        header: "Transport",
        id: "transport", 
        accessorFn: ({ transport_required }) => transport_required ? "Yes" : "No",
        size: 100,
    },
    {
        header: "Lodging",
        id: "lodging",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.lodging ? naira(travel_fee[0].lodging) : "N/A",
        size: 100,
    },
    {
        header: "Per diem / day",
        id: "meals",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.meals ? naira(travel_fee[0].meals) : "N/A",
        size: 100,
    },
    {
        header: "Nights",
        id: "nights",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.number_of_nights || "N/A",
        size: 80,
    },
    {
        header: "Interstate",
        id: "interstate",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.interstate ? naira(travel_fee[0].interstate) : "N/A",
        size: 100,
    },
    {
        header: "Airport Taxi",
        id: "airport_taxi",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.airport_taxi ? naira(travel_fee[0].airport_taxi) : "N/A",
        size: 120,
    },
    {
        header: "Car Hire",
        id: "car_hire",
        accessorFn: ({ travel_fee }) => travel_fee?.[0]?.car_hire ? naira(travel_fee[0].car_hire) : "N/A",
        size: 100,
    },
    {
        // every day of the trip, travel days at 75% (AHNi Per Diem Guide), worked out by the server
        header: "Per diem total",
        id: "meals_total",
        accessorFn: ({ travel_fee }: any) => travel_fee?.[0]?.meals_total != null ? naira(travel_fee[0].meals_total) : "N/A",
        size: 120,
    },
    {
        header: "Total",
        id: "total_amount",
        accessorFn: ({ travel_fee }: any) => travel_fee?.[0]?.total_amount != null ? naira(travel_fee[0].total_amount) : "N/A",
        size: 120,
    },
];
