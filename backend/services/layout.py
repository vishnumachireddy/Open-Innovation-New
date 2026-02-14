from pydantic import BaseModel
from typing import List, Dict

class Room(BaseModel):
    name: str
    width_ft: float
    length_ft: float
    area_sqft: float
    wall_height_ft: float = 10.0
    perimeter_ft: float
    opening_deduction_sqft: float = 21.0
    color: str
    x: float = 0.0
    y: float = 0.0

class LayoutPlan(BaseModel):
    bhk_type: str
    total_area_sqft: float
    rooms: List[Room]
    efficiency_ratio: float

def generate_layout(buildable_area: float) -> LayoutPlan:
    # 1. Determine BHK
    if buildable_area < 800:
        bhk = "1BHK"
    elif buildable_area < 1500:
        bhk = "2BHK"
    elif buildable_area < 2500:
        bhk = "3BHK"
    else:
        bhk = "4BHK"

    # 2. Allocation Ratios (Approximate for estimation)
    # Hall: 22%, Kitchen: 9%, Bed: 14%, Bath: 6%, Stair: 8%
    # We will adjust counts based on BHK
    
    rooms = []
    
    # Simple aspect ratio helper (attempt to make rooms roughly rectangular 3:4)
    def make_room(name, area, color):
        area = max(area, 1.0)  # Prevent zero/negative area
        width = (area / 1.5) ** 0.5  # assuming 1.5 ratio
        width = max(width, 0.1)  # Prevent division by zero
        length = area / width
        
        perimeter = 2 * (width + length)
        # Default opening deductions: 
        # Door: 7x3 = 21 sqft. Windows: ~15 sqft per room.
        opening_deduction = 21.0 + (15.0 if "Bedroom" in name or "Living" in name else 0.0)

        return Room(
            name=name,
            width_ft=round(width, 1),
            length_ft=round(length, 1),
            area_sqft=round(area, 1),
            perimeter_ft=round(perimeter, 1),
            opening_deduction_sqft=opening_deduction,
            color=color
        )

    # Allocation percentages
    # 1BHK: Living(35%), Kitchen(15%), Bedroom(30%), Bath(10%), Other(10%)
    # 2BHK: Living(25%), Kitchen(10%), Bed1(20%), Bed2(15%), Bath1(8%), Bath2(7%), Other(15%)
    ratios = {
        "1BHK": [("Living Hall", 0.35, "#3b82f6"), ("Kitchen", 0.15, "#10b981"), ("Master Bed", 0.30, "#f59e0b"), ("Bath", 0.10, "#8b5cf6"), ("Balcony", 0.10, "#ec4899")],
        "2BHK": [("Living Hall", 0.25, "#3b82f6"), ("Kitchen", 0.10, "#10b981"), ("Master Bed", 0.20, "#f59e0b"), ("Guest Bed", 0.15, "#ec4899"), ("Bath 1", 0.08, "#8b5cf6"), ("Bath 2", 0.07, "#06b6d4"), ("Balcony", 0.15, "#6366f1")],
        "3BHK": [("Living Hall", 0.20, "#3b82f6"), ("Kitchen", 0.10, "#10b981"), ("Master Bed", 0.18, "#f59e0b"), ("Bed 2", 0.15, "#ec4899"), ("Bed 3", 0.12, "#06b6d4"), ("Bath 1", 0.06, "#8b5cf6"), ("Bath 2", 0.06, "#14b8a6"), ("Pantry", 0.05, "#f43f5e"), ("Balcony", 0.08, "#6366f1")],
        "4BHK": [("Grand Living", 0.18, "#3b82f6"), ("Dining Area", 0.10, "#10b981"), ("Modular Kitchen", 0.08, "#14b8a6"), ("Master Suite", 0.15, "#f59e0b"), ("Ensuite Bed 2", 0.12, "#ec4899"), ("Guest Room", 0.10, "#06b6d4"), ("Study/Office", 0.08, "#8b5cf6"), ("Bath 1", 0.05, "#6366f1"), ("Bath 2", 0.05, "#f43f5e"), ("Staff Room", 0.09, "#0891b2")]
    }

    selected_ratios = ratios.get(bhk, ratios["1BHK"])
    for name, ratio, color in selected_ratios:
        rooms.append(make_room(name, buildable_area * ratio, color))


    # 3. Simple Packing Animation/Layout logic
    cur_x = 0.0
    cur_y = 0.0
    row_max_y = 0.0
    cols = 2
    
    for i, room in enumerate(rooms):
        col = i % cols
        if col == 0 and i > 0:
            cur_y += row_max_y + 4.0 # 4ft gap
            cur_x = 0.0
            row_max_y = 0.0
        
        room.x = cur_x
        room.y = cur_y
        
        cur_x += room.width_ft + 4.0
        row_max_y = max(row_max_y, room.length_ft)

    return LayoutPlan(
        bhk_type=bhk,
        total_area_sqft=round(buildable_area, 1),
        rooms=rooms,
        efficiency_ratio=0.85 
    )
