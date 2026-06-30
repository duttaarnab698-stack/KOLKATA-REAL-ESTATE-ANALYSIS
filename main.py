import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

df = pd.read_csv('data.csv')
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


# question 1 :  Which is the costliest property in the dataset?

costliest_property = df.loc[df['price_lakh'].idxmax()]

print("="*60)
print("Question 1: Which is the costliest property?")
print("="*60)

print(f"Property Name : {costliest_property['name'].title()}")
print(f"Price         : ₹ {costliest_property['price_lakh']:.2f} Lakhs")
print(f"Area          : {costliest_property['area_sqft']:.2f} Sqft")
print(f"BHK           : {int(costliest_property['bhk'])} BHK")
print(f"Furnishing    : {costliest_property['furnishing'].title()}")
print(f"Transaction   : {costliest_property['transaction'].title()}")
print(f"Status        : {costliest_property['status'].title()}")

print("="*60)

# question 2 : What are the average property price, average area (sqft), and average BHK? Presentation: KPI Summary


avg_price = df['price_lakh'].mean()
avg_area = df['area_sqft'].mean()
avg_bhk = df['bhk'].mean()

print("\n")
print("="*60)
print("Question 2: KPI Summary")
print("="*60)

print(f"Average Property Price : ₹ {avg_price:.2f} Lakhs")
print(f"Average Property Area  : {avg_area:.2f} Sqft")
print(f"Average BHK            : {avg_bhk:.2f}")

print("="*60)

# ==========================================================
# Question 3
# How does property area (sqft) influence the selling price?
# Presentation : Scatter Plot
# ==========================================================

correlation = df['area_sqft'].corr(df['price_lakh'])

print("="*60)
print("Question 3: Area vs Selling Price")
print("="*60)
print(f"Correlation : {correlation:.2f}")

plt.figure(figsize=(8,5))
sns.scatterplot(data=df, x='area_sqft', y='price_lakh')

plt.title("Area vs Selling Price")
plt.xlabel("Area (Sqft)")
plt.ylabel("Price (Lakhs)")
plt.grid(True)

plt.show()

# ==========================================================
# Question 4
# Which BHK configuration has the highest average selling price?
# Presentation : Bar Chart
# ==========================================================

bhk_price = df.groupby('bhk')['price_lakh'].mean().sort_values()

print("="*60)
print("Question 4: Average Selling Price by BHK")
print("="*60)

print(bhk_price)

plt.figure(figsize=(7,5))

bhk_price.plot(kind='bar', color='skyblue')

plt.title("Average Property Price by BHK")
plt.xlabel("BHK")
plt.ylabel("Average Price (Lakhs)")
plt.xticks(rotation=0)

plt.show()

# ==========================================================
# Question 5
# Do Ready-to-Move properties cost more than
# Under Construction properties?
# Presentation : Bar Chart + Mean Comparison
# ==========================================================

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

plt.show()

# ==========================================================
# Question 6
# Which furnishing category has the highest average property price?
# Presentation : GroupBy Summary Table
# ==========================================================

furnishing_price = (
    df.groupby('furnishing')['price_lakh']
      .mean()
      .sort_values(ascending=False)
)

print("="*60)
print("Question 6: Furnishing Category Analysis")
print("="*60)

print(furnishing_price)

# ==========================================================
# Question 7
# Which are the Top 10 most expensive residential properties?
# Presentation : Ranked Table
# ==========================================================

top10 = (
    df[['name','price_lakh','area_sqft','bhk']]
      .sort_values(by='price_lakh', ascending=False)
      .head(10)
)

print("="*60)
print("Question 7: Top 10 Costliest Properties")
print("="*60)

print(top10)

# ==========================================================
# Question 8
# Which properties provide the best value for money?
# Presentation : Ranked Table
# ==========================================================

df['price_per_sqft'] = (df['price_lakh'] * 100000) / df['area_sqft']

best_value = (
    df[['name','price_lakh','area_sqft','price_per_sqft']]
      .sort_values(by='price_per_sqft')
      .head(10)
)

print("="*60)
print("Question 8: Best Value for Money")
print("="*60)

print(best_value)

# ==========================================================
# Question 9
# How are property prices distributed?
# Presentation : Histogram
# ==========================================================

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

plt.show()

# ==========================================================
# Question 10
# Recommendation for a buyer with a budget of ₹1 Crore
# Presentation : Business Insights & Recommendations
# ==========================================================

budget = df[df['price_lakh'] <= 100]

recommend = (
    budget[['name','price_lakh','area_sqft','bhk']]
      .sort_values(
          by=['area_sqft','price_lakh'],
          ascending=[False, True]
      )
      .head(10)
)

print("="*60)
print("Question 10: Recommended Properties")
print("="*60)

print(recommend)

print("\nBusiness Insights:")
print("- Buyers with a budget of ₹1 Crore should consider spacious 2–3 BHK properties.")
print("- Semi-furnished and resale properties often offer better value for money.")
print("- Comparing price per sqft helps identify the best investment opportunities.")