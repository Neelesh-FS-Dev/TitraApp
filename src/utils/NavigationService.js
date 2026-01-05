import { CommonActions } from '@react-navigation/native';
import { strings } from '@src/constants';

let _navigator = null;

function setTopLevelNavigator(navigatorRef) {
	_navigator = navigatorRef;
}

function navigate(routeName, params) {
	if (_navigator) {
		_navigator.navigate(routeName, params);
	}
}

function goBack() {
	if (_navigator) {
		_navigator.dispatch(CommonActions.goBack());
	}
}

function reset() {
	if (_navigator) {
		_navigator.dispatch(
			CommonActions.reset({
				index: 0,
				routes: [
					{
						name: strings.AuthStack,
						state: {
							routes: [{ name: strings.LoginScreen }]
						}
					}
				]
			})
		);
	}
}

export default {
	navigate,
	setTopLevelNavigator,
	goBack,
	reset
};
