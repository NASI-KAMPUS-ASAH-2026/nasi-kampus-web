from datetime import date, datetime
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.sales_reporting import generate_report


app = FastAPI(
    title="Nasi Kampus - AI Sales Reporting API",
    version="1.1.0",
    description=(
        "REST API untuk menghasilkan laporan penjualan bulanan dan tahunan "
        "berdasarkan data transaksi yang dikirim oleh backend."
    ),
)


class SalesRecord(BaseModel):
    """Satu baris item transaksi dari backend."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    order_id: str = Field(min_length=1)
    order_date: date
    status: str = Field(min_length=1)
    qty: int = Field(ge=0)
    unit_price: int = Field(ge=0)

    @field_validator("order_date", mode="before")
    @classmethod
    def parse_order_date(cls, value: object) -> date:
        """Terima YYYY-MM-DD maupun ISO datetime dari JavaScript/Prisma."""
        if isinstance(value, datetime):
            return value.date()
        if isinstance(value, date):
            return value
        if isinstance(value, str):
            normalized = value.strip()
            if not normalized:
                raise ValueError("order_date tidak boleh kosong.")
            try:
                # Handle ISO datetime, termasuk suffix Z dan offset timezone.
                return datetime.fromisoformat(
                    normalized.replace("Z", "+00:00")
                ).date()
            except ValueError:
                try:
                    return date.fromisoformat(normalized)
                except ValueError as exc:
                    raise ValueError(
                        "order_date harus berupa tanggal YYYY-MM-DD "
                        "atau ISO datetime yang valid."
                    ) from exc
        raise ValueError("order_date harus berupa string tanggal yang valid.")


class ReportRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    period_type: Literal["monthly", "yearly"]
    year: int = Field(ge=2000, le=2100)
    month: int | None = Field(default=None, ge=1, le=12)
    records: list[SalesRecord]

    @model_validator(mode="after")
    def validate_period(self):
        if self.period_type == "monthly" and self.month is None:
            raise ValueError("month wajib diisi untuk laporan bulanan.")
        if self.period_type == "yearly" and self.month is not None:
            raise ValueError("month tidak boleh diisi untuk laporan tahunan.")
        return self


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-sales-reporting"}


@app.post("/api/v1/reports")
def create_sales_report(request: ReportRequest):
    try:
        records = [record.model_dump() for record in request.records]
        return generate_report(
            records=records,
            period_type=request.period_type,
            year=request.year,
            month=request.month,
        )
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
