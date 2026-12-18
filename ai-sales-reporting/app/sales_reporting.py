from datetime import date, datetime
from typing import Any


COMPLETED_STATUS = "selesai"
CANCELED_STATUS = "dibatalkan"


def _normalise_status(value: Any) -> str:
    return str(value or "").strip().casefold()


def _as_date(value: Any) -> date:
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if not isinstance(value, str) or not value.strip():
        raise ValueError("order_date wajib berupa tanggal yang valid.")

    normalized = value.strip()

    try:
        return datetime.fromisoformat(
            normalized.replace("Z", "+00:00")
        ).date()
    except ValueError:
        try:
            return date.fromisoformat(normalized)
        except ValueError as exc:
            raise ValueError(
                f"order_date '{value}' bukan tanggal yang valid."
            ) from exc


def _as_non_negative_int(
    value: Any,
    field_name: str,
    order_id: str
) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(
            f"{field_name} pada pesanan '{order_id}' "
            "harus berupa bilangan bulat."
        )

    if value < 0:
        raise ValueError(
            f"{field_name} pada pesanan '{order_id}' "
            "tidak boleh negatif."
        )

    return value


def _format_rupiah(value: int) -> str:
    return f"Rp{value:,.0f}".replace(",", ".")


def _period_summary(
    records: list[dict[str, Any]],
    start: date,
    end_exclusive: date
) -> dict[str, Any]:

    completed_order_ids = set()
    canceled_order_ids = set()
    order_statuses = {}
    order_dates = {}

    products_sold = 0
    revenue = 0

    for index, record in enumerate(records):

        if not isinstance(record, dict):
            raise ValueError(
                f"Record ke-{index + 1} harus berupa object."
            )

        order_id = str(record.get("order_id", "")).strip()

        if not order_id:
            raise ValueError(
                f"order_id wajib diisi pada record ke-{index + 1}."
            )

        if "order_date" not in record:
            raise ValueError(
                f"order_date wajib diisi pada pesanan '{order_id}'."
            )

        record_date = _as_date(record["order_date"])
        status = _normalise_status(record.get("status"))

        if not status:
            raise ValueError(
                f"status wajib diisi pada pesanan '{order_id}'."
            )

        if not start <= record_date < end_exclusive:
            continue

        if status not in (
            COMPLETED_STATUS,
            CANCELED_STATUS
        ):
            continue

        previous_status = order_statuses.setdefault(
            order_id, status
        )

        if previous_status != status:
            raise ValueError(
                f"Status pesanan '{order_id}' tidak konsisten "
                "antar item."
            )

        previous_date = order_dates.setdefault(
            order_id, record_date
        )

        if previous_date != record_date:
            raise ValueError(
                f"Tanggal pesanan '{order_id}' tidak konsisten "
                "antar item."
            )

        if status == COMPLETED_STATUS:

            qty = _as_non_negative_int(
                record.get("qty"),
                "qty",
                order_id
            )

            unit_price = _as_non_negative_int(
                record.get("unit_price"),
                "unit_price",
                order_id
            )

            completed_order_ids.add(order_id)

            products_sold += qty
            revenue += qty * unit_price

        elif status == CANCELED_STATUS:

            canceled_order_ids.add(order_id)

    return {
        "total_orders": len(completed_order_ids),
        "total_products_sold": products_sold,
        "total_revenue": revenue,
        "canceled_orders": len(canceled_order_ids)
    }


def calculate_growth(current: int, previous: int):
    if previous == 0:
        return None

    return round(
        ((current - previous) / previous) * 100,
        2
    )


def _growth_text(
    current: int,
    previous: int,
    is_currency: bool = False
) -> str:

    formatter = (
        _format_rupiah
        if is_currency
        else lambda value: str(value)
    )

    if previous == 0 and current > 0:
        return (
            f"mulai tercatat sebesar {formatter(current)}. "
            "Persentase pertumbuhan tidak dapat dihitung "
            "karena periode pembanding bernilai 0."
        )

    if current == 0 and previous == 0:
        return "tidak terdapat aktivitas pada kedua periode."

    growth = calculate_growth(current, previous)

    if growth > 0:
        return f"naik {growth:.2f}%"

    if growth < 0:
        return f"turun {abs(growth):.2f}%"

    return "stabil (0.00%)"


def _compare(
    current: dict,
    previous: dict,
    current_period: str,
    previous_period: str
) -> dict:

    return {
        "current_period": current_period,
        "previous_period": previous_period,

        "current": current,
        "previous": previous,

        "growth": {
            "orders": calculate_growth(
                current["total_orders"],
                previous["total_orders"]
            ),

            "products": calculate_growth(
                current["total_products_sold"],
                previous["total_products_sold"]
            ),

            "revenue": calculate_growth(
                current["total_revenue"],
                previous["total_revenue"]
            ),

            "canceled_orders": calculate_growth(
                current["canceled_orders"],
                previous["canceled_orders"]
            )
        }
    }



def _format_period(period: str, period_type: str) -> str:
    if period_type == "yearly":
        return period

    month_names = [
        "Januari", "Februari", "Maret", "April",
        "Mei", "Juni", "Juli", "Agustus",
        "September", "Oktober", "November", "Desember"
    ]

    year, month = map(int, period.split("-"))
    return f"{month_names[month - 1]} {year}"


def _build_insights(
    comparison: dict,
    period_type: str
) -> dict:

    current = comparison["current"]
    previous = comparison["previous"]

    current_period = _format_period(
        comparison["current_period"],
        period_type
    )

    previous_period = _format_period(
        comparison["previous_period"],
        period_type
    )

    current_products = current["total_products_sold"]
    previous_products = previous["total_products_sold"]

    current_revenue = current["total_revenue"]
    previous_revenue = previous["total_revenue"]

    current_orders = current["total_orders"]
    previous_orders = previous["total_orders"]

    current_cancellations = current["canceled_orders"]
    previous_cancellations = previous["canceled_orders"]

    
    def describe_metric(
        metric_name: str,
        current_value: int,
        previous_value: int,
        unit: str = ""
    ) -> str:

        current_text = f"{current_value:,}".replace(",", ".")

        if current_value == 0 and previous_value == 0:
            return (
                f"Tidak terdapat {metric_name} pada "
                f"{current_period} maupun {previous_period}."
            )

        if previous_value == 0:
            return (
                f"Terdapat {current_text}{unit} {metric_name} "
                f"pada {current_period}, sedangkan pada "
                f"{previous_period} tidak terdapat {metric_name}."
            )

        growth = calculate_growth(
            current_value,
            previous_value
        )

        if current_value > previous_value:
            return (
                f"{metric_name.capitalize()} meningkat "
                f"sebesar {growth:.2f}% pada {current_period} "
                f"dibandingkan {previous_period}."
            )

        if current_value < previous_value:
            return (
                f"{metric_name.capitalize()} menurun "
                f"sebesar {abs(growth):.2f}% pada {current_period} "
                f"dibandingkan {previous_period}."
            )

        return (
            f"{metric_name.capitalize()} stabil sebanyak "
            f"{current_text}{unit} pada {current_period}."
        )


    details = {
        "products": describe_metric(
            "produk terjual",
            current_products,
            previous_products,
            " unit"
        ),

        "revenue": (
            f"Tidak terdapat penjualan pada "
            f"{current_period} maupun {previous_period}."
            if current_revenue == 0 and previous_revenue == 0
            else (
                f"Penjualan mencapai {_format_rupiah(current_revenue)} "
                f"pada {current_period}. "
                + (
                    f"Pendapatan pada {previous_period} sebesar Rp0. "
                    "Persentase pertumbuhan tidak dapat dihitung."
                    if previous_revenue == 0
                    else (
                        "Penjualan meningkat sebesar "
                        f"{calculate_growth(current_revenue, previous_revenue):.2f}% "
                        f"dibandingkan {previous_period}."
                        if current_revenue > previous_revenue
                        else (
                            f"Penjualan menurun sebesar "
                            f"{abs(calculate_growth(current_revenue, previous_revenue)):.2f}% "
                            f"dibandingkan {previous_period}."
                            if current_revenue < previous_revenue
                            else f"Penjualan stabil dibandingkan {previous_period}."
                        )
                    )
                )
            )
        ),

        "orders": describe_metric(
            "pesanan selesai",
            current_orders,
            previous_orders,
        ),

        "cancellations": describe_metric(
            "pesanan dibatalkan",
            current_cancellations,
            previous_cancellations,
        )
    }

    if current_revenue == 0 and previous_revenue == 0:
        conclusion = (
            f"Belum terdapat penjualan pada "
            f"{current_period} maupun {previous_period}."
        )

    elif previous_revenue == 0:
        conclusion = (
            f"Penjualan pada {current_period} mencapai "
            f"{_format_rupiah(current_revenue)}. "
            f"Pendapatan pada {previous_period} sebesar Rp0, "
            "sehingga persentase pertumbuhan tidak dapat dihitung."
        )

    elif current_revenue > previous_revenue:
        conclusion = (
            f"Penjualan pada {current_period} meningkat dari "
            f"{_format_rupiah(previous_revenue)} menjadi "
            f"{_format_rupiah(current_revenue)} "
            f"dibandingkan {previous_period}."
        )

    elif current_revenue < previous_revenue:
        conclusion = (
            f"Penjualan pada {current_period} menurun dari "
            f"{_format_rupiah(previous_revenue)} menjadi "
            f"{_format_rupiah(current_revenue)} "
            f"dibandingkan {previous_period}."
        )

    else:
        conclusion = (
            f"Penjualan pada {current_period} stabil sebesar "
            f"{_format_rupiah(current_revenue)} "
            f"dibandingkan {previous_period}."
        )

    return {
        "details": details,
        "conclusion": conclusion
    }



def _build_recommendations(comparison: dict) -> list[str]:

    current = comparison["current"]
    previous = comparison["previous"]

    recommendations = []

    if not any(current.values()) and not any(previous.values()):

        return [
            "Belum tersedia aktivitas penjualan pada kedua periode. "
            "Pastikan data transaksi dan rentang tanggal yang dikirim sudah benar."
        ]

    if (
        current["total_products_sold"]
        > previous["total_products_sold"]
    ):

        recommendations.append(
            "Pertahankan ketersediaan stok produk untuk "
            "mengantisipasi peningkatan jumlah produk terjual."
        )

    elif (
        current["total_products_sold"]
        < previous["total_products_sold"]
    ):

        recommendations.append(
            "Evaluasi produk yang mengalami penurunan penjualan "
            "dan pertimbangkan promosi yang sesuai."
        )

    else:

        recommendations.append(
            "Evaluasi peluang variasi produk atau promosi "
            "untuk meningkatkan jumlah produk terjual."
        )

    if current["total_revenue"] > previous["total_revenue"]:

        recommendations.append(
            "Pertahankan strategi penjualan yang berjalan "
            "dan evaluasi faktor yang mendukung nilai penjualan."
        )

    elif current["total_revenue"] < previous["total_revenue"]:

        recommendations.append(
            "Evaluasi harga, promosi, dan penawaran "
            "untuk meningkatkan nilai penjualan."
        )

    elif current["total_revenue"] == 0:

        recommendations.append(
            "Periksa ketersediaan produk, kanal pemesanan, "
            "dan pencatatan transaksi."
        )

    else:

        recommendations.append(
            "Pertimbangkan strategi untuk meningkatkan nilai "
            "transaksi tanpa mengorbankan margin."
        )

    if (
        current["canceled_orders"]
        > previous["canceled_orders"]
    ):

        recommendations.append(
            "Evaluasi proses pemesanan dan konfirmasi pembayaran "
            "untuk mengurangi pembatalan."
        )

    elif (
        current["canceled_orders"]
        < previous["canceled_orders"]
    ):

        recommendations.append(
            "Pertahankan proses pelayanan dan konfirmasi pesanan "
            "yang membantu menekan pembatalan."
        )

    return recommendations


def generate_report(
    records: list[dict],
    period_type: str,
    year: int,
    month: int | None = None
) -> dict:

    if (
        isinstance(year, bool)
        or not isinstance(year, int)
        or not 2000 <= year <= 2100
    ):
        raise ValueError(
            "year harus berupa bilangan bulat antara 2000 sampai 2100."
        )

    if period_type == "monthly":

        if (
            month is None
            or isinstance(month, bool)
            or not isinstance(month, int)
            or not 1 <= month <= 12
        ):
            raise ValueError(
                "Untuk laporan bulanan, month wajib diisi antara 1 sampai 12."
            )

        start = date(year, month, 1)

        if month == 12:
            end = date(year + 1, 1, 1)
        else:
            end = date(year, month + 1, 1)

        previous_start = (
            date(year - 1, 12, 1)
            if month == 1
            else date(year, month - 1, 1)
        )

        current_period = f"{year}-{month:02d}"
        previous_period = (
            f"{previous_start.year}-{previous_start.month:02d}"
        )

    elif period_type == "yearly":

        if month is not None:
            raise ValueError(
                "month tidak boleh diisi untuk laporan tahunan."
            )

        start = date(year, 1, 1)
        end = date(year + 1, 1, 1)

        previous_start = date(year - 1, 1, 1)

        current_period = str(year)
        previous_period = str(year - 1)

    else:

        raise ValueError(
            "period_type hanya boleh 'monthly' atau 'yearly'."
        )

    if not isinstance(records, list):
        raise ValueError("records harus berupa list.")

    current_summary = _period_summary(
        records,
        start,
        end
    )

    previous_summary = _period_summary(
        records,
        previous_start,
        start
    )

    comparison = _compare(
        current_summary,
        previous_summary,
        current_period,
        previous_period
    )

    return {
        "period_type": period_type,
        "period": current_period,

        "summary": current_summary,

        "comparison": comparison,

        "business_insights": _build_insights(
            comparison,
            period_type
        ),

        "business_recommendations": _build_recommendations(
            comparison
        )
    }