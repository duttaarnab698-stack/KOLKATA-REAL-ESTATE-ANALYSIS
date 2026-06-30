import json

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns


SHOW_PLOTS = False


def show_or_close_plot():
    if SHOW_PLOTS:
        plt.show()
    else:
        plt.close()


def format_price_lakh(price_lakh):
    if price_lakh >= 100:
        return f"Rs. {price_lakh / 100:.2f} Cr"
    return f"Rs. {price_lakh:.2f} Lakhs"


def property_record(row, include_value=False):
    record = {
        "name": row["name"].title(),
        "price_lakh": round(float(row["price_lakh"]), 2),
        "price": format_price_lakh(float(row["price_lakh"])),
        "area_sqft": round(float(row["area_sqft"]), 2),
        "bhk": round(float(row["bhk"]), 2),
        "furnishing": row["furnishing"].title(),
        "transaction": row["transaction"].title(),
        "status": row["status"].title(),
    }

    if include_value and "price_per_sqft" in row:
        record["price_per_sqft"] = round(float(row["price_per_sqft"]), 2)

    return record


def load_and_clean_data(csv_path="data.csv"):
    df = pd.read_csv(csv_path)
    # print(df.head())
    # print(df.columns.tolist())

    # print(df.info())

    # Data Cleaning

    df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_')  # Remove leading/trailing whitespace from column names
    # print(df.columns.tolist())
    df = df.drop_duplicates()

    # Numerical Columns Cleaning

    df['area_sqft'] = (
        df['area']
        .astype(str)
        .str.replace(',', '', regex=False)
        .str.extract(r'(\d+(?:\.\d+)?)', expand=False)
        .astype(float)
    )

    price_parts = (
        df['price']
        .astype(str)
        .str.replace(',', '', regex=False)
        .str.lower()
        .str.extract(r'(\d+(?:\.\d+)?)\s*([a-z]+)', expand=True)
    )

    df['price_lakh'] = price_parts[0].astype(float)
    df.loc[price_parts[1].eq('cr'), 'price_lakh'] *= 100

    df['bhk'] = (
        df['name']
        .astype(str)
        .str.extract(r'(\d+)\s*bhk', flags=2, expand=False)
        .astype(float)
    )

    numeric_columns = ['area_sqft', 'price_lakh', 'bhk']
    for column in numeric_columns:
        df[column] = df[column].fillna(df[column].median())

    # Categorical Columns Cleaning

    categorical_columns = ['name', 'furnishing', 'transaction', 'status']
    for column in categorical_columns:
        df[column] = (
            df[column]
            .astype('string')
            .str.strip()
            .str.lower()
            .str.replace(r'\s+', ' ', regex=True)
            .fillna('unknown')
        )

    df['furnishing'] = df['furnishing'].replace({
        'semi-furnished': 'semi furnished'
    })

    # print(df[['area_sqft', 'price_lakh', 'bhk', 'furnishing', 'transaction', 'status']].head())

    return df


def create_price_distribution(df):
    distribution = pd.cut(
        df['price_lakh'],
        bins=[0, 50, 100, 150, 200, 250, 300],
        labels=['0-50 Lakhs', '50 Lakhs-1 Cr', '1-1.5 Cr', '1.5-2 Cr', '2-2.5 Cr', '2.5-3 Cr'],
        include_lowest=True
    ).value_counts().sort_index()

    return [
        {"range": str(price_range), "property_count": int(count)}
        for price_range, count in distribution.items()
    ]


def build_results(df):
    # question 1 :  Which is the costliest property in the dataset?

    costliest_property = df.loc[df['price_lakh'].idxmax()]

    # question 2 : What are the average property price, average area (sqft), and average BHK? Presentation: KPI Summary

    avg_price = df['price_lakh'].mean()
    avg_area = df['area_sqft'].mean()
    avg_bhk = df['bhk'].mean()

    # ==========================================================
    # Question 3
    # How does property area (sqft) influence the selling price?
    # Presentation : Scatter Plot
    # ==========================================================

    correlation = df['area_sqft'].corr(df['price_lakh'])
    scatter_plot_data = [
        {
            "property_name": row["name"].title(),
            "area_sqft": round(float(row["area_sqft"]), 2),
            "price_lakh": round(float(row["price_lakh"]), 2),
            "bhk": round(float(row["bhk"]), 2),
        }
        for _, row in df.iterrows()
    ]

    # ==========================================================
    # Question 4
    # Which BHK configuration has the highest average selling price?
    # Presentation : Bar Chart
    # ==========================================================

    bhk_price = df.groupby('bhk')['price_lakh'].mean().sort_values()
    average_price_by_bhk = [
        {"bhk": round(float(bhk), 2), "average_price_lakh": round(float(price), 2)}
        for bhk, price in bhk_price.items()
    ]

    # ==========================================================
    # Question 5
    # Do Ready-to-Move properties cost more than
    # Under Construction properties?
    # Presentation : Bar Chart + Mean Comparison
    # ==========================================================

    status_price = df.groupby('status')['price_lakh'].mean()
    average_price_by_status = [
        {"status": status.title(), "average_price_lakh": round(float(price), 2)}
        for status, price in status_price.items()
    ]

    # ==========================================================
    # Question 6
    # Which furnishing category has the highest average property price?
    # Presentation : GroupBy Summary Table
    # ==========================================================

    furnishing_price = (
        df.groupby('furnishing')
          .agg(
              average_price_lakh=('price_lakh', 'mean'),
              average_area_sqft=('area_sqft', 'mean'),
              average_bhk=('bhk', 'mean'),
              property_count=('name', 'count')
          )
          .sort_values(by='average_price_lakh', ascending=False)
          .reset_index()
    )
    furnishing_summary = [
        {
            "furnishing": row["furnishing"].title(),
            "average_price_lakh": round(float(row["average_price_lakh"]), 2),
            "average_area_sqft": round(float(row["average_area_sqft"]), 2),
            "average_bhk": round(float(row["average_bhk"]), 2),
            "property_count": int(row["property_count"]),
        }
        for _, row in furnishing_price.iterrows()
    ]

    # ==========================================================
    # Question 7
    # Which are the Top 10 most expensive residential properties?
    # Presentation : Ranked Table
    # ==========================================================

    top10 = (
        df[['name','price_lakh','area_sqft','bhk','furnishing','transaction','status']]
          .sort_values(by='price_lakh', ascending=False)
          .head(10)
    )

    # ==========================================================
    # Question 8
    # Which properties provide the best value for money?
    # Presentation : Ranked Table
    # ==========================================================

    df['price_per_sqft'] = (df['price_lakh'] * 100000) / df['area_sqft']

    best_value = (
        df[['name','price_lakh','area_sqft','bhk','furnishing','transaction','status','price_per_sqft']]
          .sort_values(by='price_per_sqft')
          .head(10)
    )

    # ==========================================================
    # Question 9
    # How are property prices distributed?
    # Presentation : Histogram
    # ==========================================================

    price_distribution_data = create_price_distribution(df)

    # ==========================================================
    # Question 10
    # Recommendation for a buyer with a budget of Rs. 1 Crore
    # Presentation : Business Insights & Recommendations
    # ==========================================================

    budget = df[df['price_lakh'] <= 100]

    recommend = (
        budget[['name','price_lakh','area_sqft','bhk','furnishing','transaction','status','price_per_sqft']]
          .sort_values(
              by=['area_sqft','price_lakh'],
              ascending=[False, True]
          )
          .head(10)
    )

    business_recommendations = {
        "insights": [
            "Buyers with a budget of Rs. 1 Crore should consider spacious 2-3 BHK properties.",
            "Semi-furnished and resale properties often offer better value for money.",
            "Comparing price per sqft helps identify the best investment opportunities.",
        ],
        "recommended_properties_under_1_cr": [
            property_record(row, include_value=True)
            for _, row in recommend.iterrows()
        ],
    }

    results = {
        "kpi_summary": {
            "total_properties": int(len(df)),
            "average_price_lakh": round(float(avg_price), 2),
            "average_price": format_price_lakh(float(avg_price)),
            "average_area_sqft": round(float(avg_area), 2),
            "average_bhk": round(float(avg_bhk), 2),
        },
        "costliest_property": property_record(costliest_property),
        "average_price": {
            "value_lakh": round(float(avg_price), 2),
            "formatted": format_price_lakh(float(avg_price)),
        },
        "average_area": {
            "value_sqft": round(float(avg_area), 2),
        },
        "average_bhk": {
            "value": round(float(avg_bhk), 2),
        },
        "scatter_plot_data": {
            "correlation": round(float(correlation), 2),
            "points": scatter_plot_data,
        },
        "average_price_by_bhk": average_price_by_bhk,
        "average_price_by_status": average_price_by_status,
        "furnishing_summary": furnishing_summary,
        "top_10_costliest_properties": [
            property_record(row)
            for _, row in top10.iterrows()
        ],
        "best_value_for_money_properties": [
            property_record(row, include_value=True)
            for _, row in best_value.iterrows()
        ],
        "price_distribution_data": price_distribution_data,
        "business_recommendations": business_recommendations,
    }

    return results


def export_results(results, output_path="results.json"):
    with open(output_path, "w", encoding="utf-8") as file:
        json.dump(results, file, indent=4, ensure_ascii=False)


def print_analysis(df, results):
    costliest_property = df.loc[df['price_lakh'].idxmax()]

    print("="*60)
    print("Question 1: Which is the costliest property?")
    print("="*60)

    print(f"Property Name : {costliest_property['name'].title()}")
    print(f"Price         : Rs. {costliest_property['price_lakh']:.2f} Lakhs")
    print(f"Area          : {costliest_property['area_sqft']:.2f} Sqft")
    print(f"BHK           : {int(costliest_property['bhk'])} BHK")
    print(f"Furnishing    : {costliest_property['furnishing'].title()}")
    print(f"Transaction   : {costliest_property['transaction'].title()}")
    print(f"Status        : {costliest_property['status'].title()}")

    print("="*60)

    print("\n")
    print("="*60)
    print("Question 2: KPI Summary")
    print("="*60)

    print(f"Average Property Price : Rs. {results['kpi_summary']['average_price_lakh']:.2f} Lakhs")
    print(f"Average Property Area  : {results['kpi_summary']['average_area_sqft']:.2f} Sqft")
    print(f"Average BHK            : {results['kpi_summary']['average_bhk']:.2f}")

    print("="*60)

    print("="*60)
    print("Question 3: Area vs Selling Price")
    print("="*60)
    print(f"Correlation : {results['scatter_plot_data']['correlation']:.2f}")

    plt.figure(figsize=(8,5))
    sns.scatterplot(data=df, x='area_sqft', y='price_lakh')

    plt.title("Area vs Selling Price")
    plt.xlabel("Area (Sqft)")
    plt.ylabel("Price (Lakhs)")
    plt.grid(True)

    show_or_close_plot()

    print("="*60)
    print("Question 4: Average Selling Price by BHK")
    print("="*60)

    bhk_price = df.groupby('bhk')['price_lakh'].mean().sort_values()
    print(bhk_price)

    plt.figure(figsize=(7,5))

    bhk_price.plot(kind='bar', color='skyblue')

    plt.title("Average Property Price by BHK")
    plt.xlabel("BHK")
    plt.ylabel("Average Price (Lakhs)")
    plt.xticks(rotation=0)

    show_or_close_plot()

    status_price = df.groupby('status')['price_lakh'].mean()

    print("="*60)
    print("Question 5: Property Status vs Average Price")
    print("="*60)

    print(status_price)

    plt.figure(figsize=(6,5))

    status_price.plot(kind='bar', color=['green','orange'])

    plt.title("Average Price by Property Status")
    plt.xlabel("Status")
    plt.ylabel("Average Price (Lakhs)")
    plt.xticks(rotation=0)

    show_or_close_plot()

    furnishing_price = (
        df.groupby('furnishing')['price_lakh']
          .mean()
          .sort_values(ascending=False)
    )

    print("="*60)
    print("Question 6: Furnishing Category Analysis")
    print("="*60)

    print(furnishing_price)

    top10 = (
        df[['name','price_lakh','area_sqft','bhk']]
          .sort_values(by='price_lakh', ascending=False)
          .head(10)
    )

    print("="*60)
    print("Question 7: Top 10 Costliest Properties")
    print("="*60)

    print(top10)

    best_value = (
        df[['name','price_lakh','area_sqft','price_per_sqft']]
          .sort_values(by='price_per_sqft')
          .head(10)
    )

    print("="*60)
    print("Question 8: Best Value for Money")
    print("="*60)

    print(best_value)

    plt.figure(figsize=(8,5))

    sns.histplot(
        df['price_lakh'],
        bins=20,
        kde=True,
        color='royalblue'
    )

    plt.title("Property Price Distribution")
    plt.xlabel("Price (Lakhs)")
    plt.ylabel("Number of Properties")

    show_or_close_plot()

    print("="*60)
    print("Question 10: Recommended Properties")
    print("="*60)

    recommend = pd.DataFrame(results["business_recommendations"]["recommended_properties_under_1_cr"])
    print(recommend)

    print("\nBusiness Insights:")
    for insight in results["business_recommendations"]["insights"]:
        print(f"- {insight}")


def main():
    df = load_and_clean_data()
    results = build_results(df)
    export_results(results)
    print_analysis(df, results)
    print("\nresults.json generated successfully.")


if __name__ == "__main__":
    main()
