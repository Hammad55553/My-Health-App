import { colors } from '../theme';
import { MealStatus } from '../services/healthService';

export const getSugarLevelInfo = (value: number | undefined | null, mealStatus?: MealStatus | null) => {
    if (value === undefined || value === null) {
        return {
            color: colors.text.secondary,
            status: 'N/A',
            range: '-'
        };
    }

    if (value < 70) {
        return {
            color: colors.low,
            status: 'Low',
            range: '< 70'
        };
    }

    let highLimit = 180;
    let rangeStr = '70-180';

    if (mealStatus === 'fasting' || mealStatus === 'before_meal') {
        highLimit = 130;
        rangeStr = '70-130';
    } else if (mealStatus === 'after_meal') {
        highLimit = 180;
        rangeStr = '70-180';
    } else {
        // General or default
        highLimit = 140; // Defaulting to a safe middle ground if status unknown
        rangeStr = '70-140';
    }

    if (value > highLimit) {
        return {
            color: colors.danger,
            status: 'High',
            range: `> ${highLimit}`
        };
    }

    return {
        color: colors.success,
        status: 'Normal',
        range: rangeStr
    };
};
